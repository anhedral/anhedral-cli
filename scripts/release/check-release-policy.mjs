import { assertFrameworkReference, validStackCatalog } from '../plugin/plugin-package-policy.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const RELEASE_ARTIFACT_ACTIONS = Object.freeze({
  upload: '043fb46d1a93c77aae656e7c1c64a875d1fc6a0a', // actions/upload-artifact v7.0.1
  download: '3e5f45b2cfb9172054b4087a40e8e0b5a5461e7c', // actions/download-artifact v8.0.1
});

export function isValidSemver(value) {
  if (typeof value !== 'string' || !SEMVER_PATTERN.test(value)) return false;
  const prerelease = value.split('+', 1)[0].split('-').slice(1).join('-');
  return (
    prerelease === '' ||
    prerelease
      .split('.')
      .every((part) => !/^\d+$/.test(part) || part === '0' || !part.startsWith('0'))
  );
}

export function validateReleaseDeclaration(packageJson) {
  return isValidSemver(packageJson.version)
    ? []
    : [`package.json version is not valid SemVer: ${JSON.stringify(packageJson.version)}`];
}

export function validateGeneratorVersion(packageJson, versionSource) {
  const declared = versionSource.match(/export const GENERATOR_VERSION = '([^']+)'/)?.[1];
  if (!declared) return ['src/version.ts must declare GENERATOR_VERSION as a string literal'];
  return declared === packageJson.version
    ? []
    : [
        `src/version.ts generator version ${declared} does not match package.json ${packageJson.version}`,
      ];
}

function renovateRegex(value) {
  if (typeof value !== 'string') throw new Error('Renovate regex must be a string');
  if (value.startsWith('/') && value.lastIndexOf('/') > 0) {
    const lastSlash = value.lastIndexOf('/');
    return new RegExp(value.slice(1, lastSlash), value.slice(lastSlash + 1).replace('g', ''));
  }
  return new RegExp(value);
}

export function validateRenovateExtraction(root, renovate) {
  const failures = [];
  if (renovate.$schema !== 'https://docs.renovatebot.com/renovate-schema.json') {
    failures.push('renovate.json must declare the official Renovate schema');
  }
  if (!Array.isArray(renovate.customManagers) || renovate.customManagers.length === 0) {
    failures.push('renovate.json must define customManagers for non-package pins');
    return failures;
  }

  const candidateFiles = [
    'package.json',
    ...readdirSync(path.join(root, '.github', 'workflows')).map(
      (name) => `.github/workflows/${name}`,
    ),
    ...readdirSync(path.join(root, 'src'))
      .filter((name) => name.endsWith('.ts'))
      .map((name) => `src/${name}`),
  ];

  renovate.customManagers.forEach((manager, managerIndex) => {
    if (manager.customType !== 'regex') {
      failures.push(`renovate.json customManagers[${managerIndex}] must use customType=regex`);
      return;
    }
    let filePatterns;
    let matchPatterns;
    try {
      filePatterns = (manager.managerFilePatterns ?? []).map(renovateRegex);
      matchPatterns = (manager.matchStrings ?? []).map((value) => new RegExp(value));
    } catch (error) {
      failures.push(
        `renovate.json customManagers[${managerIndex}] has invalid regex: ${error.message}`,
      );
      return;
    }
    const matchingFiles = candidateFiles.filter((file) =>
      filePatterns.some((pattern) => pattern.test(file)),
    );
    if (matchingFiles.length === 0) {
      failures.push(`renovate.json customManagers[${managerIndex}] matches no maintained files`);
      return;
    }
    const sources = matchingFiles.map(
      (file) => `${file}\n${readFileSync(path.join(root, file), 'utf8')}`,
    );
    if (matchPatterns.length === 0) {
      failures.push(`renovate.json customManagers[${managerIndex}] defines no extraction patterns`);
    }
    matchPatterns.forEach((pattern, patternIndex) => {
      if (!sources.some((source) => pattern.test(source))) {
        failures.push(
          `renovate.json customManagers[${managerIndex}].matchStrings[${patternIndex}] extracts no current pins`,
        );
      }
    });
  });
  return failures;
}

function validateTrustedRelease(releaseWorkflow) {
  const failures = [];
  const tag = releaseWorkflow.split('\n  tag:')[1] ?? '';
  const beforeTag = releaseWorkflow.split('\n  tag:')[0];
  if (
    /ref:\s*\$\{\{\s*inputs\./.test(beforeTag) ||
    (beforeTag.match(/ref: main/g) ?? []).length !== 2 ||
    (beforeTag.match(/name: Require the prepared main commit/g) ?? []).length !== 2 ||
    !tag.includes('ref: ${{ inputs.release_sha }}') ||
    !tag.includes('name: Require the published candidate commit') ||
    !tag.includes(
      'node scripts/release/check-release-registry.mjs verify .artifacts/release/metadata.json',
    ) ||
    !releaseWorkflow.includes('if: inputs.finalize_only != true') ||
    !releaseWorkflow.includes('name: Require existing exact publication before finalization')
  ) {
    failures.push(
      '.github/workflows/release.yml: publication checkouts require current main; finalization requires exact published candidate and registry identity',
    );
  }
  const releaseTrigger =
    releaseWorkflow.match(/^on:\s*$[\s\S]*?(?=^[a-zA-Z0-9_-]+:\s*(?:$|\S))/m)?.[0] ?? '';
  if (/^\s{2}workflow_dispatch:/m.test(releaseTrigger)) {
    failures.push(
      '.github/workflows/release.yml: reusable release must be dispatched through release-on-main.yml for trusted publishing',
    );
  }
  if (/\bFORCE_JAVASCRIPT_ACTIONS_TO_NODE24\b/.test(releaseWorkflow)) {
    failures.push(
      '.github/workflows/release.yml: release actions must declare Node.js 24 instead of relying on the temporary force override',
    );
  }
  return failures;
}

function validateReleaseArtifacts(releaseWorkflow) {
  const failures = [];
  const artifactActionCounts = { upload: 0, download: 0 };
  for (const match of releaseWorkflow.matchAll(/actions\/(upload|download)-artifact@([^#\s]+)/g)) {
    const kind = match[1];
    const reference = match[2];
    artifactActionCounts[kind] += 1;
    if (reference !== RELEASE_ARTIFACT_ACTIONS[kind]) {
      failures.push(
        `.github/workflows/release.yml: actions/${kind}-artifact must use the reviewed Node.js 24 pin ${RELEASE_ARTIFACT_ACTIONS[kind]}`,
      );
    }
  }
  if (artifactActionCounts.upload === 0 || artifactActionCounts.download === 0) {
    failures.push(
      '.github/workflows/release.yml: release must upload and download the exact verified artifact',
    );
  }
  if (!/npm publish "\.\/\.artifacts\/release\/\$TARBALL" --ignore-scripts/.test(releaseWorkflow)) {
    failures.push(
      '.github/workflows/release.yml: npm publish must use an explicit local .artifacts/release tarball path',
    );
  }
  return failures;
}

function validateGitHubReleaseAssets(releaseWorkflow) {
  const failures = [];
  const tagJob = releaseWorkflow.match(/^  tag:[\s\S]*$/m)?.[0] ?? '';
  const releasePublishCount = [...tagJob.matchAll(/gh release edit "\$TAG" --draft=false/g)].length;
  if (
    !/METADATA="\.artifacts\/release\/metadata\.json"/.test(tagJob) ||
    !/gh release upload[\s\S]*?"\$METADATA#release integrity metadata"/.test(tagJob) ||
    !/gh release create "\$TAG" \\\n\s+--draft "\$\{LATEST_ARGS\[@\]\}" \\/.test(tagJob) ||
    !tagJob.includes('if [ "$FINALIZE_ONLY" = "true" ]; then LATEST_ARGS=(--latest=false); fi') ||
    [...tagJob.matchAll(/gh release edit "\$TAG" --draft=false "\$\{LATEST_ARGS\[@\]\}"/g)]
      .length !== 2 ||
    releasePublishCount !== 2 ||
    !/gh release download[\s\S]*?--pattern metadata\.json/.test(tagJob) ||
    !/cmp "\$ASSET" "\$DOWNLOAD_DIR\/\$TARBALL"/.test(tagJob) ||
    !/cmp "\$METADATA" "\$DOWNLOAD_DIR\/metadata\.json"/.test(tagJob)
  ) {
    failures.push(
      '.github/workflows/release.yml: GitHub releases must attach .artifacts/release/metadata.json with the tarball',
    );
  }
  return failures;
}

function validateReviewedRelease(releaseOnMainWorkflow, releaseWorkflow) {
  const failures = [];
  if (!releaseWorkflow.includes('ANHEDRAL_EXPECTED_SOURCE_REVISION: ${{ inputs.release_sha }}'))
    failures.push(
      '.github/workflows/release.yml: release metadata must match the exact reviewed source revision',
    );
  if (
    !/^  verify:\n    if: github\.repository == 'anhedral\/anhedral-cli' && inputs\.finalize_only$/m.test(
      releaseWorkflow,
    ) ||
    !/^  prepare:\n    if: github\.repository == 'anhedral\/anhedral-cli' && github\.ref == 'refs\/heads\/main'$/m.test(
      releaseOnMainWorkflow,
    )
  )
    failures.push(
      'Release preparation and reusable verification must reject other repository contexts before checkout.',
    );
  const trigger =
    releaseOnMainWorkflow.match(/^on:\s*$[\s\S]*?(?=^[a-zA-Z0-9_-]+:\s*(?:$|\S))/m)?.[0] ?? '';
  if (
    !/^  workflow_dispatch:$/m.test(trigger) ||
    /^  (?!workflow_dispatch:)[a-zA-Z_]+:/m.test(trigger) ||
    /workflow_run|git push|gh pr create|prepare-auto-release/.test(releaseOnMainWorkflow)
  )
    failures.push(
      '.github/workflows/release-on-main.yml: publication must require explicit reviewed-candidate dispatch without automatic source changes',
    );
  const reviewGuard =
    releaseOnMainWorkflow.match(
      /name: Require exact reviewed commit[\s\S]*?(?=\n      - name:|\n  release:)/,
    )?.[0] ?? '';
  if (
    !/REVIEWED_SHA: \$\{\{ inputs\.release_sha \|\| github\.sha \}\}/.test(reviewGuard) ||
    !/git rev-parse HEAD/.test(reviewGuard) ||
    !/REVIEWED_CLI: \$\{\{ inputs\.cli_integrity \}\}/.test(reviewGuard) ||
    !/REVIEWED_PLUGIN: \$\{\{ inputs\.plugin_integrity \}\}/.test(reviewGuard) ||
    !/valid SHA-512 SRI values/.test(reviewGuard)
  )
    failures.push(
      '.github/workflows/release-on-main.yml: dispatch must pin the exact reviewed main commit',
    );
  if (
    !/ANHEDRAL_EXPECTED_INTEGRITY: \$\{\{ inputs\.cli_integrity \}\}/.test(releaseWorkflow) ||
    !/ANHEDRAL_EXPECTED_PLUGIN_INTEGRITY: \$\{\{ inputs\.plugin_integrity \}\}/.test(
      releaseWorkflow,
    ) ||
    (
      releaseWorkflow.match(
        /ANHEDRAL_EXPECTED_PLUGIN_INTEGRITY: \$\{\{ needs\.verify\.outputs\.plugin_integrity \}\}/g,
      ) ?? []
    ).length !== 1
  )
    failures.push(
      '.github/workflows/release.yml: every release gate must require the reviewed CLI and plugin artifacts',
    );
  if (
    !/Require successful CI for the reviewed commit/.test(releaseOnMainWorkflow) ||
    !/gh run list --workflow ci\.yml --branch main --commit "\$REVIEWED_SHA" --status success/.test(
      releaseOnMainWorkflow,
    )
  )
    failures.push(
      '.github/workflows/release-on-main.yml: the reviewed commit must have successful full CI',
    );
  const candidate =
    releaseWorkflow.match(
      /name: Locate successful main CI candidate[\s\S]*?(?=\n      - name: Verify release artifact)/,
    )?.[0] ?? '';
  if (
    !candidate.includes('RELEASE_SHA: ${{ inputs.release_sha }}') ||
    !candidate.includes(
      'gh run list --workflow ci.yml --branch main --commit "$RELEASE_SHA" --status success',
    ) ||
    !candidate.includes('select(.event == "push" or .event == "workflow_dispatch")') ||
    !candidate.includes('name: release-candidate') ||
    !candidate.includes('run-id: ${{ steps.candidate.outputs.run_id }}') ||
    !candidate.includes('github-token: ${{ github.token }}') ||
    !candidate.includes('if [ "$CANDIDATE_RUN_ID" != "$CURRENT_RUN_ID" ]; then') ||
    !candidate.includes(
      'anhedral/anhedral-cli/.github/workflows/release-on-main.yml@refs/heads/main',
    ) ||
    !candidate.includes('test "$FINALIZE_ONLY" != "true" || exit 1') ||
    !candidate.includes('test "$FINALIZE_ONLY" = "true" || exit 1') ||
    !candidate.includes('node scripts/release/release-candidate-run.mjs')
  )
    failures.push(
      '.github/workflows/release.yml: candidate must come from successful trusted main CI for the exact reviewed commit',
    );
  if (
    !releaseOnMainWorkflow.includes('framework_version: ${{ inputs.framework_version }}') ||
    !releaseOnMainWorkflow.includes('cli_integrity: ${{ inputs.cli_integrity }}') ||
    !releaseOnMainWorkflow.includes('select(.event == "push" or .event == "workflow_dispatch")') ||
    !reviewGuard.includes('"$REVIEWED_SHA" != "$DISPATCH_SHA"')
  )
    failures.push(
      'Release preparation must pin the dispatch, trusted CI and reviewed framework digest.',
    );
  if (!/^    environment: npm$/m.test(releaseWorkflow))
    failures.push(
      '.github/workflows/release.yml: publication must retain the protected npm environment',
    );
  return failures;
}

function validateTrustedPublishing(
  reusableReleaseJob,
  publishJob,
  releaseWorkflow,
  releaseOnMainWorkflow,
) {
  const failures = [];
  if (
    !/release_sha:\s*\$\{\{ needs\.prepare\.outputs\.release_sha \}\}/.test(reusableReleaseJob) ||
    !/inputs\.release_sha/.test(releaseWorkflow)
  ) {
    failures.push('release workflows must publish the exact prepared release commit');
  }
  if (!/^\s{6}id-token:\s*write\s*$/m.test(reusableReleaseJob)) {
    failures.push(
      '.github/workflows/release-on-main.yml: reusable release caller must grant id-token=write',
    );
  }
  if (!/^\s{6}id-token:\s*write\s*$/m.test(publishJob)) {
    failures.push('.github/workflows/release.yml: publish job must grant id-token=write');
  }
  if (!/^\s{10}registry-url:\s*https:\/\/registry\.npmjs\.org\s*$/m.test(publishJob)) {
    failures.push(
      '.github/workflows/release.yml: publish job must configure the npm registry for OIDC',
    );
  }
  if (!/Require OIDC-capable npm/.test(publishJob) || !/npm 11\.5\.1 or newer/.test(publishJob)) {
    failures.push(
      '.github/workflows/release.yml: publish job must require an OIDC-capable npm CLI',
    );
  }
  if (
    !/npm publish [^\n]*--provenance\b/.test(publishJob) ||
    /--provenance=false/.test(publishJob)
  ) {
    failures.push('.github/workflows/release.yml: public npm publication must attach provenance');
  }
  if (
    !publishJob.includes(
      "github.repository == 'anhedral/anhedral-cli' && github.ref == 'refs/heads/main'",
    ) ||
    !publishJob.includes(
      "github.workflow_ref == 'anhedral/anhedral-cli/.github/workflows/release-on-main.yml@refs/heads/main'",
    ) ||
    !publishJob.includes('EXPECTED: ${{ inputs.cli_integrity }}') ||
    !publishJob.includes(
      'node scripts/release/unified.mjs .artifacts/release "$VERSION" "$EXPECTED"',
    ) ||
    !publishJob.includes('CHANNEL: ${{ steps.unified.outputs.tag }}') ||
    !publishJob.includes('--tag "$CHANNEL" --access public') ||
    !publishJob.includes('check-release-registry.mjs verify') ||
    (releaseWorkflow.match(/npm publish /g) ?? []).length !== 1 ||
    /--tag[= ]latest|npm dist-tag/.test(releaseWorkflow)
  )
    failures.push('Only reviewed unified archives may publish to next or candidate.');
  const releaseAuthentication = `${releaseOnMainWorkflow}\n${releaseWorkflow}`;
  if (
    /\b(?:NODE_AUTH_TOKEN|NPM_TOKEN|NPM_CONFIG_USERCONFIG)\b|:_authToken/.test(
      releaseAuthentication,
    )
  ) {
    failures.push(
      'release workflows must use trusted publishing without long-lived npm credentials',
    );
  }
  return failures;
}

function validateWorkflowSource(relative, source) {
  const failures = [];
  if (source.includes('\t')) failures.push(`${relative}: YAML must not contain tab indentation`);
  if (!/^name:\s*\S+/m.test(source)) failures.push(`${relative}: missing workflow name`);
  if (!/^on:\s*(?:$|\S+)/m.test(source)) failures.push(`${relative}: missing on trigger`);
  if (!/^jobs:\s*$/m.test(source)) failures.push(`${relative}: missing jobs mapping`);
  if (!/^permissions:\s*$/m.test(source))
    failures.push(`${relative}: missing top-level least-privilege permissions`);
  if (/^\s*pull_request_target:/m.test(source))
    failures.push(`${relative}: pull_request_target is not permitted`);
  if (/\b(?:curl|wget)\b[^\n]*\|\s*(?:ba)?sh\b/.test(source))
    failures.push(`${relative}: remote shell pipelines are not permitted`);
  return [...failures, ...validateJobTimeouts(relative, source)];
}

function validateJobTimeouts(relative, source) {
  const failures = [];
  for (const match of source.matchAll(/^\s{2}([a-zA-Z0-9_-]+):\s*$/gm)) {
    if (['contents', 'actions', 'id-token', 'packages', 'pull-requests'].includes(match[1]))
      continue;
    const jobStart = match.index;
    const nextJob = source.slice(jobStart + 1).search(/^  [a-zA-Z0-9_-]+:\s*$/m);
    const jobSource =
      nextJob < 0 ? source.slice(jobStart) : source.slice(jobStart, jobStart + 1 + nextJob);
    if (
      /\b(?:runs-on|uses):/.test(jobSource) &&
      !/timeout-minutes:/.test(jobSource) &&
      !/^\s{4}uses:/m.test(jobSource)
    ) {
      failures.push(`${relative}: job ${match[1]} must set timeout-minutes`);
    }
  }
  return failures;
}

export function validateWorkflowPolicy(root) {
  const failures = [];
  const workflowsRoot = path.join(root, '.github', 'workflows');
  const names = new Map();
  for (const filename of readdirSync(workflowsRoot).filter((name) => /\.ya?ml$/.test(name))) {
    const relative = `.github/workflows/${filename}`;
    const source = readFileSync(path.join(root, relative), 'utf8');
    failures.push(...validateWorkflowSource(relative, source));
    const name = source.match(/^name:\s*(.+)$/m)?.[1]?.trim();
    if (name) {
      if (names.has(name))
        failures.push(`${relative}: duplicates workflow name ${name} from ${names.get(name)}`);
      names.set(name, relative);
    }
  }
  const releaseWorkflow = readFileSync(path.join(workflowsRoot, 'release.yml'), 'utf8');
  failures.push(...validateTrustedRelease(releaseWorkflow));
  failures.push(
    ...validateReleaseArtifacts(releaseWorkflow),
    ...validateGitHubReleaseAssets(releaseWorkflow),
  );
  const releaseOnMainWorkflow = readFileSync(
    path.join(workflowsRoot, 'release-on-main.yml'),
    'utf8',
  );
  const reusableReleaseJob = releaseOnMainWorkflow.match(/^  release:[\s\S]*$/m)?.[0] ?? '';
  const publishJob =
    releaseWorkflow.match(/^  publish:[\s\S]*?(?=^  [a-zA-Z0-9_-]+:\s*$)/m)?.[0] ?? '';
  failures.push(...validateReviewedRelease(releaseOnMainWorkflow, releaseWorkflow));
  failures.push(
    ...validateTrustedPublishing(
      reusableReleaseJob,
      publishJob,
      releaseWorkflow,
      releaseOnMainWorkflow,
    ),
  );
  return failures;
}

function validatePluginRelease(root, standaloneVersion) {
  const manifest = JSON.parse(readFileSync(path.join(root, 'plugin/plugin.json'), 'utf8'));
  const failures = [];
  const stack = JSON.parse(
    readFileSync(path.join(root, 'assets/stack-guides/stack-registry.json'), 'utf8'),
  );
  const framework = JSON.parse(
    readFileSync(path.join(root, 'plugin/references/framework.json'), 'utf8'),
  );
  const version = framework.version;
  try {
    assertFrameworkReference(framework, manifest.version);
  } catch (error) {
    failures.push('Invalid framework plugin reference: ' + error.message);
  }
  // Both marketplaces install the same immutable tag tree, so they share one comparison.
  // Immutable release tags retain their public installation path. Checkout
  // source lives in plugin/ and is packed into that tag tree.
  const claudeManifest = JSON.parse(
    readFileSync(path.join(root, 'plugin/.claude-plugin/plugin.json'), 'utf8'),
  );
  for (const { file, label, installPath, strict } of [
    {
      file: '.agents/plugins/marketplace.json',
      label: 'Marketplace',
      installPath: './plugins/anhedral',
      strict: (entry) => entry.policy?.installation === 'AVAILABLE',
    },
    {
      file: '.claude-plugin/marketplace.json',
      label: 'Claude marketplace',
      installPath: 'plugins/anhedral',
      strict: (entry) => entry.version === version && claudeManifest.version === version,
    },
  ]) {
    const entry = JSON.parse(readFileSync(path.join(root, file), 'utf8')).plugins?.find(
      (plugin) => plugin.name === 'anhedral',
    );
    if (
      entry?.source?.source !== 'git-subdir' ||
      entry.source.url !== 'https://github.com/anhedral/anhedral-cli.git' ||
      entry.source.path !== installPath ||
      entry.source.ref !== `plugin-v${version}` ||
      entry.category !== 'Developer Tools' ||
      !strict(entry)
    )
      failures.push(`${label} must pin the matching self-contained plugin release`);
  }
  if (
    manifest.version !== version ||
    stack.cliVersion !== standaloneVersion ||
    stack.id !== 'anhedral-stack' ||
    stack.name !== 'Anhedral Stack' ||
    stack.items !== undefined ||
    !validStackCatalog(stack)
  )
    failures.push('Plugin must match the framework and historical Stack must match its generator');
  if (manifest.extensions['com.openai'].interface.shortDescription.length > 30)
    failures.push('Plugin subtitle must fit the public directory limit');
  return failures;
}

export function checkReleasePolicy(root) {
  const packageJson = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const versionSource = readFileSync(path.join(root, 'src', 'version.ts'), 'utf8');
  const renovate = JSON.parse(readFileSync(path.join(root, 'renovate.json'), 'utf8'));
  return [
    ...validatePluginRelease(root, packageJson.version),
    ...validateReleaseDeclaration(packageJson),
    ...validateGeneratorVersion(packageJson, versionSource),
    ...validateWorkflowPolicy(root),
    ...validateRenovateExtraction(root, renovate),
  ];
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(import.meta.dirname, '../..');
  const failures = checkReleasePolicy(root);
  if (failures.length > 0) {
    console.error(failures.join('\n'));
    process.exit(1);
  }
  console.log('Release, workflow, and Renovate policy passed');
}
