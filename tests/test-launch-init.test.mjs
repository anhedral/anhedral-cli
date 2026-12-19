import assert from 'node:assert/strict';
import test from 'node:test';
import { parse as parseYaml } from 'yaml';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const cli = path.resolve('dist/bin.js');
const workspace = mkdtempSync(path.join(tmpdir(), 'anhedral-launch-tests-'));
const run = (args, cwd = workspace) =>
  spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 30000,
    env: { ...process.env, CI: '1' },
  });
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
function generate(name, extra = []) {
  const destination = path.join(workspace, name);
  const result = run([
    'init',
    destination,
    '--skip-install',
    '--catalog-pins',
    '--no-git',
    '--json',
    ...extra,
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(path.join(destination, 'apps')), false);
  const web = run(['add', 'web', '--skip-install', '--catalog-pins'], destination);
  assert.equal(web.status, 0, web.stderr);
  return destination;
}
test.after(() => rmSync(workspace, { recursive: true, force: true }));

test('public init defaults to shadcn without UI ownership metadata', () => {
  const root = generate('core');
  const configuration = json(path.join(root, 'anhedral.json'));
  assert.equal(configuration.composition.foundation, 'turborepo');
  assert.equal(configuration.composition.contractVersion, 3);
  assert.deepEqual(configuration.capabilities.installed, ['web']);
  const web = json(path.join(root, 'apps/web/package.json'));
  assert.ok(web.dependencies['@tanstack/react-start']);
  assert.equal(web.scripts.dev, 'vite dev --host 0.0.0.0 --port 3000');
  assert.equal(web.dependencies.next, undefined);
  assert.equal(web.dependencies['@opennextjs/cloudflare'], undefined);
  for (const file of ['apps/web/src/server.ts', 'apps/web/src/routes/index.tsx'])
    assert.ok(existsSync(path.join(root, file)), file);
  for (const directory of [
    'apps/api',
    'packages/db',
    'apps/mobile',
    'apps/extension',
    'apps/desktop',
  ])
    assert.equal(existsSync(path.join(root, directory)), false);
  assert.equal(web.dependencies['better-auth'], undefined);
  assert.equal(configuration.setup.cliVersion, configuration.composition.generatorVersion);
  const policy = parseYaml(readFileSync(path.join(root, 'pnpm-workspace.yaml'), 'utf8'));
  assert.deepEqual(policy.allowBuilds, { esbuild: true, workerd: true });
  assert.equal(policy.onlyBuiltDependencies, undefined);
  assert.equal(policy.dangerouslyAllowAllBuilds, undefined);
  assert.equal(run(['stack', 'doctor', '--json'], root).status, 0);
  const app = path.join(root, 'apps/web');
  assert.equal(existsSync(path.join(app, '.anhedral-ui.json')), false);
  assert.equal(existsSync(path.join(app, 'ANHEDRAL_UI_LICENSES')), false);
  assert.equal(
    json(path.join(app, 'components.json')).$schema,
    'https://ui.shadcn.com/schema.json',
  );
  assert.equal(existsSync(path.join(app, 'LICENSE.shadcn')), false);
  for (const component of ['button', 'input', 'label'])
    assert.match(
      readFileSync(path.join(app, `src/components/ui/${component}.tsx`), 'utf8'),
      /Copyright \(c\) 2023 shadcn/,
    );
  assert.equal(run(['ui', 'doctor', '--json'], root).status, 1);
});

test('dry run does not create a destination and distinguishes literal flag-shaped directories', () => {
  const root = path.join(workspace, 'preview');
  const result = run(['init', root, '--dry-run', '--json']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).capabilities, []);
  assert.equal(existsSync(root), false);
  const literal = run(['init', '--dry-run', '--json', '--', '--stripe']);
  assert.equal(literal.status, 0, literal.stderr);
  assert.equal(JSON.parse(literal.stdout).capabilities.includes('stripe'), false);
});

function assertBucketSchema(root) {
  assert.ok(json(path.join(root, 'packages/db/package.json')).dependencies['@anhedral/bucket']);
  assert.match(
    readFileSync(path.join(root, 'packages/db/src/schema.ts'), 'utf8'),
    /bucket\('files'\)\.files\(storedFiles,/,
  );
}

test('backend is one atomic addition, with storage and Stripe independently progressive', () => {
  const root = generate('progression');
  let result = run(
    ['add', 'api', 'db', 'auth', '--skip-install', '--catalog-pins', '--json'],
    root,
  );
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(json(path.join(root, 'anhedral.json')).capabilities.installed, [
    'web',
    'hono',
    'db',
    'database-auth',
  ]);
  assert.ok(existsSync(path.join(root, 'apps/api/src/auth.ts')));
  assert.ok(existsSync(path.join(root, 'apps/web/src/routes/sign-in.tsx')));
  const server = readFileSync(path.join(root, 'apps/web/src/server.ts'), 'utf8');
  assert.match(server, /createStartHandler\(defaultStreamHandler\)/);
  assert.match(
    server,
    /return handler\(request, \{ context: \{ api: bindings.ANHEDRAL_API \} \}\)/,
  );
  assert.doesNotMatch(server, /server-entry|handler\.fetch/);

  assert.equal(existsSync(path.join(root, 'apps/api/src/features/storage.ts')), false);
  assert.match(
    readFileSync(path.join(root, 'apps/api/src/auth-features.ts'), 'utf8'),
    /emailPassword: false/,
  );
  assert.equal(
    json(path.join(root, 'packages/db/package.json')).dependencies['@anhedral/bucket'],
    undefined,
  );
  result = run(['add', 'storage', '--skip-install', '--catalog-pins', '--json'], root);
  assert.equal(result.status, 0, result.stderr);
  result = run(['add', 'payment', '--skip-install', '--catalog-pins', '--json'], root);
  assert.equal(result.status, 0, result.stderr);
  assertBucketSchema(root);
  assert.ok(existsSync(path.join(root, 'apps/api/src/features/storage.ts')));
  assert.ok(existsSync(path.join(root, 'apps/api/src/features/stripe.ts')));
  assert.equal(json(path.join(root, 'anhedral.json')).composition.foundation, 'turborepo');
  assert.equal(run(['stack', 'doctor', '--json'], root).status, 0);
});

test('missing backend stops before storage writes, while explicit dependency expansion is supported', () => {
  const root = generate('prerequisites');
  assert.notEqual(
    run(['add', 'storage', '--skip-install', '--catalog-pins', '--json'], root).status,
    0,
  );
  assert.equal(existsSync(path.join(root, 'apps/api')), false);
  const result = run(
    ['add', 'payment', '--with-dependencies', '--skip-install', '--catalog-pins', '--json'],
    root,
  );
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(json(path.join(root, 'anhedral.json')).capabilities.installed, [
    'web',
    'hono',
    'db',
    'database-auth',
    'stripe',
  ]);
  assert.equal(existsSync(path.join(root, 'apps/api/src/features/storage.ts')), false);
});

test('Stripe additions preserve customized composition adapters', () => {
  const root = generate('customized');
  const file = path.join(root, 'apps/web/vite.config.ts');
  const edited = readFileSync(file, 'utf8') + '// customer customization\n';
  writeFileSync(file, edited);
  const result = run(
    ['add', 'api', 'db', 'auth', '--skip-install', '--catalog-pins', '--json'],
    root,
  );
  assert.notEqual(result.status, 0);
  assert.equal(readFileSync(file, 'utf8'), edited);
  assert.equal(existsSync(path.join(root, 'apps/api/src/features/stripe.ts')), false);
});

test('init preserves an existing ignore file and refuses existing applications', () => {
  const root = path.join(workspace, 'ignore');
  mkdirSync(root);
  writeFileSync(path.join(root, '.gitignore'), '# customer rule\nlocal-material/\n');
  const first = run(['init', root, '--skip-install', '--catalog-pins', '--no-git', '--json']);
  assert.equal(first.status, 0, first.stderr);
  assert.match(
    readFileSync(path.join(root, '.gitignore'), 'utf8'),
    /# customer rule\nlocal-material\//,
  );
  const before = readFileSync(path.join(root, 'anhedral.json'), 'utf8');
  assert.notEqual(
    run(['init', root, '--skip-install', '--catalog-pins', '--no-git', '--json']).status,
    0,
  );
  assert.equal(readFileSync(path.join(root, 'anhedral.json'), 'utf8'), before);
});

test('new starters contain local generator metadata without Platform state', () => {
  const root = generate('local-source');
  const config = json(path.join(root, 'anhedral.json'));
  assert.equal(config.setup.cliVersion, json(path.resolve('package.json')).version);
  assert.equal(existsSync(path.join(root, 'deployment.json')), false);
  assert.equal(existsSync(path.join(root, '.anhedral', 'platform')), false);
});

test('self-hosted init previews and generates project-local service data', () => {
  const root = path.join(workspace, 'self-hosted');
  const args = [
    'init',
    '--target',
    'self-hosted',
    root,
    '--json',
    '--catalog-pins',
    '--skip-install',
    '--no-git',
  ];
  const preview = run([...args, '--dry-run']);
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(JSON.parse(preview.stdout).target, 'self-hosted');
  assert.equal(existsSync(root), false);
  const result = run(args);
  assert.equal(result.status, 0, result.stderr);
  assertBucketSchema(root);
  const compose = parseYaml(readFileSync(path.join(root, 'compose.yaml'), 'utf8'));
  assert.equal(compose.services.api.depends_on.seaweedfs.condition, 'service_healthy');
  assert.ok(compose.services.seaweedfs.healthcheck.test[1].includes('/dir/status'));
  for (const [service, mount] of [
    ['postgres', '/var/lib/postgresql/data'],
    ['seaweedfs', '/data'],
  ]) {
    assert.ok(existsSync(path.join(root, 'data', service)));
    assert.deepEqual(compose.services[service].volumes, ['./data/' + service + ':' + mount]);
  }
  const notice = readFileSync(path.join(root, 'data/README.md'), 'utf8');
  for (const warning of ['Anhedral generated', 'Do not delete', 'Do not commit'])
    assert.ok(notice.includes(warning), warning);
  const gitignore = readFileSync(path.join(root, '.gitignore'), 'utf8');
  for (const mount of ['postgres', 'seaweedfs'])
    assert.ok(gitignore.split('\n').includes('/data/' + mount + '/'));
  assert.match(readFileSync(path.join(root, '.dockerignore'), 'utf8'), /^data\/$/m);

  assert.equal(existsSync(path.join(root, 'apps/web/wrangler.jsonc')), false);
  assert.equal(json(path.join(root, 'anhedral.json')).standard.hosting, 'self-hosted');
  const doctor = run(['stack', 'doctor', '--json'], root);
  assert.equal(doctor.status, 0, doctor.stderr);
  assert.equal(JSON.parse(doctor.stdout).sourceReady, true);
  for (const cmd of [
    ['stack', 'update', '--dry-run'],
    ['add', 'storage', '--dry-run'],
  ])
    assert.match(run(cmd, root).stderr, /self-hosted/);
  assert.notEqual(run(['init', 'all', '--target', 'self-hosted', '--dry-run']).status, 0);
  assert.notEqual(run(['init', '--target', 'typo', '--dry-run']).status, 0);
});
