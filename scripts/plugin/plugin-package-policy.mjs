import assert from 'node:assert/strict';
// Reviewed public distribution: changing this list requires ownership review.
const sharedFiles = [
  '.claude-plugin/plugin.json',
  'LICENSE',
  'assets/anhedral-mark-dark.svg',
  'assets/anhedral-mark.svg',
  'plugin.json',
  'references/capabilities.md',
  'references/stack-registry.json',
  'references/stack-standard.md',
  'references/ui.md',
];
function distribution(skills) {
  return [
    ...sharedFiles,
    ...skills.flatMap((skill) => [
      `skills/anhedral-${skill}/SKILL.md`,
      `skills/anhedral-${skill}/agents/openai.yaml`,
    ]),
  ];
}
const corePluginFiles = distribution([
  'scaffold-stack',
  'migrate-to-stack',
  'develop-stack',
  'monetize-stack',
  'recommended-plugins',
  'deployment-strategies',
]);
const previousPluginFiles = Object.freeze([
  ...corePluginFiles,
  'mcp.json',
  '.mcp.json',
  'skills/anhedral-deployment-strategies/references/anhedral-platform.md',
  'skills/anhedral-deployment-strategies/references/cloudflare-and-neon.md',
  'skills/anhedral-deployment-strategies/references/self-hosted-linux.md',
  'skills/anhedral-monetize-stack/references/revenuecat.md',
  'skills/anhedral-monetize-stack/references/stripe.md',
  'skills/anhedral-recommended-plugins/references/providers.md',
]);
const standalonePluginFiles = Object.freeze([
  '.claude-plugin/plugin.json',
  '.mcp.json',
  'LICENSE',
  'assets/anhedral-mark-dark.svg',
  'assets/anhedral-mark.svg',
  'mcp.json',
  'plugin.json',
  'references/stack-additions.md',
  'references/stack-architecture.md',
  'references/stack-registry.json',
  'references/web-ui.md',
  'skills/billing/SKILL.md',
  'skills/billing/agents/openai.yaml',
  'skills/billing/references/revenuecat.md',
  'skills/billing/references/stripe.md',
  'skills/deployment/SKILL.md',
  'skills/deployment/agents/openai.yaml',
  'skills/deployment/references/cloudflare-and-neon.md',
  'skills/deployment/references/self-hosted-linux.md',
  'skills/development/SKILL.md',
  'skills/development/agents/openai.yaml',
  'skills/migration/SKILL.md',
  'skills/migration/agents/openai.yaml',
  'skills/provider-plugins/SKILL.md',
  'skills/provider-plugins/agents/openai.yaml',
  'skills/provider-plugins/references/installation.md',
  'skills/scaffolding/SKILL.md',
  'skills/scaffolding/agents/openai.yaml',
]);
export const frameworkSkills = Object.freeze([
  'scaffolding',
  'development',
  'migration',
  'deployment',
  'billing',
  'provider-plugins',
]);
export const pluginPackageFiles = Object.freeze([
  '.claude-plugin/plugin.json',
  'LICENSE',
  'assets/anhedral-mark-dark.svg',
  'assets/anhedral-mark.svg',
  'plugin.json',
  'references/framework.json',
  ...frameworkSkills.flatMap((name) => [
    `skills/${name}/SKILL.md`,
    `skills/${name}/agents/openai.yaml`,
  ]),
]);

export function usesFramework(version) {
  const [major, minor] = version.split('.').map(Number);
  return major > 0 || (major === 0 && minor >= 30);
}

export function assertFrameworkReference(reference, version) {
  assert.deepEqual(Object.keys(reference).sort(), [
    'integrity',
    'name',
    'node',
    'packageManager',
    'sha256',
    'version',
  ]);
  assert.equal(reference.name, 'anhedral');
  assert.match(version, /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/);
  assert.ok(usesFramework(version), 'Expected a unified framework release');
  assert.equal(reference.version, version, 'Framework and plugin versions must match');
  assert.match(reference.sha256, /^[a-f0-9]{64}$/);
  assert.match(reference.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/);
  assert.match(reference.node, /^>=\d+\.\d+\.\d+$/);
  assert.match(reference.packageManager, /^pnpm@\d+\.\d+\.\d+$/);
}

export function assertPluginPackageFiles(names, { publishedVersion } = {}) {
  const [major, minor, patch] = (publishedVersion ?? '').split('.').map(Number);
  const previousLayout = major === 0 && (minor < 27 || (minor === 27 && patch <= 7));
  let expected = previousLayout
    ? corePluginFiles
    : publishedVersion && !usesFramework(publishedVersion)
      ? standalonePluginFiles
      : pluginPackageFiles;
  if (major === 0 && (minor < 27 || (minor === 27 && patch <= 1))) {
    const skills = ['init', 'design'];
    const earlyRelease = minor < 26 || (minor === 26 && patch === 0);
    if (!earlyRelease || [...names].some((name) => name.startsWith('skills/anhedral-deploy-'))) {
      skills.push('deploy-cloud', 'deploy-self-hosted');
    }
    if (minor === 27 && patch === 1) skills.push('platform');
    expected = distribution(skills);
  }
  if (publishedVersion === '0.27.2')
    expected = distribution([
      'scaffold-app',
      'design-web-ui',
      'deploy-cloudflare-neon',
      'self-host-compose',
      'manage-platform-project',
    ]);
  if (major === 0 && minor === 27 && patch >= 3 && patch <= 5) {
    const skills = [
      'scaffold-stack',
      'migrate-to-stack',
      'develop-stack',
      'deploy-cloudflare-neon',
      'deploy-self-hosted-linux',
      'deploy-anhedral-platform',
    ];
    if (patch >= 4) skills.push('monetize-stack', 'recommended-plugins');
    expected = distribution(skills);
  }
  if (major === 0 && (minor < 27 || (minor === 27 && patch <= 6)))
    expected = [...expected, 'references/software-factory.md'];
  if (publishedVersion === '0.27.8')
    expected = previousPluginFiles.filter((name) => !['mcp.json', '.mcp.json'].includes(name));
  if (publishedVersion === '0.27.9') expected = previousPluginFiles;
  if (['0.27.10', '0.27.11'].includes(publishedVersion))
    expected = [...standalonePluginFiles, 'skills/deployment/references/anhedral-platform.md'];
  assert.deepEqual(
    [...names].sort(),
    [...expected].sort(),
    'Plugin files must match the reviewed public distribution',
  );
}

export function validStackCatalog(stack, { legacy = false } = {}) {
  const names = Object.keys(stack.additions ?? {})
    .sort()
    .join(',');
  if (legacy && stack.schemaVersion === 1)
    return stack.foundation?.id === 'tanstack-start' && names === 'backend,payment,storage';
  const current =
    'api,auth,cli,client-sync,db,desktop,in-app-purchases,mobile,payment,rtc,storage,web,web-extension';
  const previous = current.replace('api,auth,', 'api,auth,backend,');
  return (
    stack.schemaVersion === 2 &&
    stack.foundation?.id === 'turborepo' &&
    (names === current || (legacy && names === previous))
  );
}
