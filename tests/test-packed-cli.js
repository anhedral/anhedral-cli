import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSyncPortable } from '../scripts/spawn-command.mjs';
import { parseNpmPackJson } from '../scripts/release/npm-pack.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const npmCache = mkdtempSync(path.join(tmpdir(), 'anhedral-npm-cache-'));

function run(command, args, cwd) {
  const result = spawnSyncPortable(command, args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      npm_config_cache: npmCache,
      ANHEDRAL_PLUGIN_DATA: path.join(npmCache, 'plugin-data'),
    },
  });
  const stdout = String(result.stdout ?? '');
  const stderr = String(result.stderr ?? '');
  assert.equal(
    result.status,
    0,
    `${command} ${args.join(' ')} failed\nstdout:\n${stdout}\nstderr:\n${stderr}`,
  );
  return { stdout, stderr };
}

function runInstalledCli(cwd) {
  const binRoot = path.join(cwd, 'node_modules', '.bin');
  const binPath = path.join(binRoot, process.platform === 'win32' ? 'anhedral.cmd' : 'anhedral');
  assert.equal(existsSync(binPath), true, `installed CLI shim should exist at ${binPath}`);

  return run(binPath, ['--help'], cwd);
}

function runInstalledScaffold(installRoot) {
  const binRoot = path.join(installRoot, 'node_modules', '.bin');
  const binPath = path.join(binRoot, process.platform === 'win32' ? 'anhedral.cmd' : 'anhedral');
  const projectRoot = path.join(installRoot, 'packed-project');
  const plan = JSON.parse(
    run(binPath, ['init', projectRoot, '--dry-run', '--json'], installRoot).stdout,
  );
  assert.deepEqual(plan.products, []);
  assert.equal(existsSync(projectRoot), false);
  const created = JSON.parse(
    run(binPath, ['init', projectRoot, '--no-git', '--json'], installRoot).stdout,
  );
  assert.equal(created.generated, true);
  assert.equal(existsSync(path.join(projectRoot, 'apps')), false);
  run(binPath, ['add', 'web', '--cwd', projectRoot], installRoot);
  assert.ok(existsSync(path.join(projectRoot, 'pnpm-lock.yaml')));
  assert.ok(
    existsSync(path.join(projectRoot, 'apps/web/node_modules/@tanstack/react-start/package.json')),
  );
  assert.equal(existsSync(path.join(projectRoot, 'apps/mobile')), false);
  assert.equal(existsSync(path.join(projectRoot, 'apps/web/.anhedral-ui.json')), false);
  assert.equal(existsSync(path.join(projectRoot, 'apps/web/LICENSE.shadcn')), false);
  const shadcn = JSON.parse(
    readFileSync(path.join(projectRoot, 'apps/web/components.json'), 'utf8'),
  );
  assert.equal(shadcn.$schema, 'https://ui.shadcn.com/schema.json');
  for (const name of ['auth', 'billing', 'managed-email'])
    assert.equal(existsSync(path.join(projectRoot, 'packages', name)), false);
  assert.equal(existsSync(path.join(projectRoot, '.anhedral')), false);
  const stack = JSON.parse(
    run(binPath, ['stack', 'list', '--json', '--cwd', projectRoot], installRoot).stdout,
  );
  assert.equal(stack.stack.name, 'Anhedral Stack');
  assert.equal(stack.stack.id, 'anhedral-stack');
  assert.deepEqual(Object.keys(stack.stack.additions), [
    'web',
    'mobile',
    'desktop',
    'web-extension',
    'cli',
    'api',
    'db',
    'auth',
    'storage',
    'payment',
    'in-app-purchases',
    'client-sync',
    'rtc',
  ]);
  const addition = JSON.parse(
    run(
      binPath,
      ['add', 'payment', '--with-dependencies', '--skip-install', '--json', '--cwd', projectRoot],
      installRoot,
    ).stdout,
  );
  assert.equal(addition.sourceInstalled, true);
  assert.ok(existsSync(path.join(projectRoot, 'apps/api/src/features/stripe.ts')));
  assert.ok(existsSync(path.join(projectRoot, 'apps/api/wrangler.jsonc')));
  for (const command of [
    'inspect',
    'ship',
    'auth',
    'services',
    'deploy',
    'production',
    'staging',
    'source',
    'login',
  ]) {
    const result = spawnSyncPortable(
      process.execPath,
      [path.join(installRoot, 'node_modules/anhedral/dist/bin.js'), command, '--json'],
      { cwd: installRoot, encoding: 'utf8' },
    );
    assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stderr).code, 'UNKNOWN_COMMAND');
  }
}

function resolveProvidedTarball(argument) {
  const providedPath = path.resolve(argument);
  if (!providedPath.endsWith('.json')) return providedPath;

  const metadata = JSON.parse(readFileSync(providedPath, 'utf8'));
  assert.equal(
    metadata.filename,
    path.basename(metadata.filename),
    'artifact filename must be a basename',
  );
  return path.join(path.dirname(providedPath), metadata.filename);
}

let ownsTarball = false;
let tarballPath;

if (process.argv[2]) {
  tarballPath = resolveProvidedTarball(process.argv[2]);
  assert.equal(existsSync(tarballPath), true, `provided tarball should exist at ${tarballPath}`);
} else {
  const packResult = run(npmCommand, ['pack', '--json', '--ignore-scripts'], repoRoot);
  const packed = parseNpmPackJson(packResult.stdout);
  const tarballName = packed[0]?.filename;
  assert.equal(typeof tarballName, 'string', 'npm pack should report a tarball filename');
  tarballPath = path.join(repoRoot, tarballName);
  ownsTarball = true;
}

const installRoot = mkdtempSync(path.join(tmpdir(), 'anhedral-packed-cli-'));

try {
  if (!ownsTarball) {
    const framework = JSON.parse(
      readFileSync(path.join(repoRoot, 'plugin/references/framework.json'), 'utf8'),
    );
    assert.equal(
      createHash('sha256').update(readFileSync(tarballPath)).digest('hex'),
      framework.sha256,
      'Only run exact artifact smoke on the reviewed public framework',
    );
  }
  run(
    npmCommand,
    ['install', '--ignore-scripts', '--no-audit', '--no-fund', tarballPath],
    installRoot,
  );
  const packageJson = JSON.parse(
    readFileSync(path.join(installRoot, 'node_modules/anhedral/package.json'), 'utf8'),
  );
  if (ownsTarball || packageJson.bin.anhedral === 'dist/bin.js') {
    await checkStandalone(packageJson);
  } else {
    checkPublishedFramework(packageJson);
  }
} finally {
  rmSync(installRoot, { recursive: true, force: true });
  rmSync(npmCache, { recursive: true, force: true });
  if (ownsTarball) unlinkSync(tarballPath);
}

console.log('Packed CLI smoke test passed');

async function checkStandalone(packageJson) {
  const patch = readFileSync(
    path.join(installRoot, 'node_modules/anhedral/assets/patches/braces@3.0.3.patch'),
    'utf8',
  );
  assert.match(patch, /diff --git/);
  assert.ok(
    existsSync(path.join(installRoot, 'node_modules/anhedral/assets/patches/LICENSE.braces')),
  );
  assert.equal(packageJson.bin.anhedral, 'dist/bin.js');
  assert.equal(packageJson.types, './dist/index.d.ts');
  assert.ok(packageJson.dependencies.zod, 'portable schemas require Zod in production installs');
  assert.deepEqual(Object.keys(packageJson.bin), ['anhedral']);
  assert.deepEqual(Object.keys(packageJson.exports), ['.']);
  assert.match(runInstalledCli(installRoot).stdout, /anhedral init/);
  const { supportsWorkspaceRuntime } = await import(
    pathToFileURL(path.join(installRoot, 'node_modules/anhedral/dist/runtime-policy.js'))
  );
  if (supportsWorkspaceRuntime(process.versions.node)) runInstalledScaffold(installRoot);
  else {
    const destination = path.join(installRoot, 'unsupported-workspace');
    const result = spawnSyncPortable(
      process.execPath,
      [
        path.join(installRoot, 'node_modules/anhedral/dist/bin.js'),
        'init',
        destination,
        '--skip-install',
        '--no-git',
        '--json',
      ],
      { cwd: installRoot, encoding: 'utf8' },
    );
    assert.equal(result.status, 1);
    assert.match(JSON.parse(result.stderr).error, /Generated workspaces require Node.js/);
    assert.equal(
      existsSync(destination),
      false,
      'unsupported workspace initialization writes no files',
    );
    const preview = JSON.parse(
      run(
        process.execPath,
        [
          path.join(installRoot, 'node_modules/anhedral/dist/bin.js'),
          'init',
          destination,
          '--dry-run',
          '--json',
        ],
        installRoot,
      ).stdout,
    );
    assert.equal(preview.dryRun, true);
  }
  assert.equal(existsSync(path.join(npmCache, 'plugin-data')), false);
  run(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `
    import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
    import fs from 'node:fs';
    import path from 'node:path';
    import { pathToFileURL } from 'node:url';
    const installed = path.resolve('node_modules/anhedral');
    const { configureDependencyPatches, writeDependencyAudit } = await import(pathToFileURL(path.join(installed, 'dist/dependency-patches.js')));
    const root = path.resolve('installed-patch-probe');
    fs.mkdirSync(root);
    fs.writeFileSync(path.join(root, 'package.json'), '{}');
    fs.writeFileSync(path.join(root, 'pnpm-workspace.yaml'), 'packages: []' + String.fromCharCode(10));
    fs.writeFileSync(path.join(root, 'pnpm-lock.yaml'), ['packages:', '  braces@3.0.3:', '  node-forge@1.4.0:', ''].join(String.fromCharCode(10)));
    writeDependencyAudit(root);
    assert.deepEqual(fs.readFileSync(path.join(root, 'scripts/audit-deps.mjs')), fs.readFileSync(path.join(installed, 'assets/patches/audit-deps.mjs')));
    assert.equal(configureDependencyPatches(root), true);
    for (const name of ['braces@3.0.3.patch', 'LICENSE.braces', 'node-forge@1.4.0.patch', 'LICENSE.node-forge'])
      assert.deepEqual(fs.readFileSync(path.join(root, 'patches', name)), fs.readFileSync(path.join(installed, 'assets/patches', name)));
    assert.equal(configureDependencyPatches(root), false);
  `,
    ],
    installRoot,
  );
  const imported = run(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      [
        "const packageApi = await import('anhedral');",
        "if (typeof packageApi.scaffoldAnhedralStack !== 'function') throw new Error('missing Anhedral Stack generator');",
        "if (Object.hasOwn(packageApi.parseInitOptions(['sdk','--dry-run']), 'products')) throw new Error('legacy SDK selector leaked');",
        "if (Object.hasOwn(packageApi, 'scaffoldStandardProject')) throw new Error('retired scaffoldStandardProject export');",
        "if (Object.hasOwn(packageApi, 'parseStandardOptions')) throw new Error('retired parseStandardOptions export');",
      ].join('\n'),
    ],
    installRoot,
  );
  assert.equal(imported.stdout, '');
}
function checkPublishedFramework(pkg) {
  const reference = JSON.parse(
    readFileSync(path.join(repoRoot, 'plugin/references/framework.json'), 'utf8'),
  );
  assert.equal(pkg.version, reference.version);
  assert.equal(pkg.engines.node, reference.node);
  assert.equal(pkg.bin.anhedral, 'internal/cli/bin.mjs');
  const cli = path.join(installRoot, 'node_modules/anhedral', pkg.bin.anhedral);
  const invoke = (...args) => run(process.execPath, [cli, ...args], installRoot).stdout;
  assert.equal(invoke('--version').trim(), reference.version);
  assert.match(invoke('--help'), /anhedral init/);
  for (const workspace of [false, true]) {
    const dir = workspace ? 'workspace' : 'single';
    invoke('init', dir, '--no-git', '--skip-install', ...(workspace ? ['--workspace'] : []));
    const project = path.join(installRoot, dir);
    const starter = JSON.parse(readFileSync(path.join(project, 'package.json'), 'utf8'));
    assert.equal(starter.dependencies.anhedral, reference.version);
    assert.equal(starter.packageManager, reference.packageManager);
    const screen = workspace ? 'apps/clients/src/page.tsx' : 'app/page.tsx';
    const ui = workspace ? 'packages/ui/src/components/ui' : 'components/ui';
    const loader = workspace ? 'apps/api/src/loader.ts' : 'api/loader.ts';
    for (const file of [screen, loader, ui + '/button.tsx', ui + '/button.web.tsx', 'AGENTS.md'])
      assert.ok(existsSync(path.join(project, file)), file);
    // Project commands resolve the starter's build-time dependencies.
    // Exercise the installed project rather than the bootstrap CLI in the parent.
    const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
    run(pnpm, ['install', '--ignore-scripts'], project);
    const lock = readFileSync(path.join(project, 'pnpm-lock.yaml'), 'utf8');
    assert.ok(lock.includes(reference.integrity), 'Starter did not install the approved framework');
    const local = (...args) => run(pnpm, ['exec', 'anhedral', ...args], project).stdout;
    assert.equal(local('--version').trim(), reference.version);
    assert.match(local('add', 'ui', '--list'), /checkbox/);
    const preview = local('add', 'ui', 'checkbox', '--dry-run');
    assert.ok(preview.includes(ui + '/checkbox/'), preview);
    local('check');
    assert.equal(existsSync(path.join(project, ui, 'checkbox')), false);
  }
}
