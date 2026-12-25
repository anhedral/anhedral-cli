import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runCapabilityCommand } from '../dist/composition/command.js';
import { parseInitOptions, scaffoldAnhedralStack } from '../dist/index.js';

const offline = () => {
  throw Error('unexpected external command');
};
const sink = { write: () => {} };
async function project(t, ...additions) {
  const root = mkdtempSync(path.join(tmpdir(), 'anhedral-dev-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  await scaffoldAnhedralStack(
    { ...parseInitOptions([root, '--no-git', '--skip-install', '--catalog-pins']), name: 'notes' },
    offline,
    { quiet: true },
  );
  if (additions.length) await add(root, ...additions);
  return root;
}
async function run(root, verb, ...args) {
  const cwd = process.cwd();
  process.chdir(root);
  try {
    await runCapabilityCommand(
      verb,
      args,
      {
        json: true,
        io: { out: sink, err: sink, stdinTTY: false, stdoutTTY: false, stderrTTY: false },
      },
      offline,
    );
  } finally {
    process.chdir(cwd);
  }
}
const add = (root, ...args) => run(root, 'add', ...args, '--skip-install', '--catalog-pins');
const json = (root, file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const scripts = (root) => json(root, 'package.json').scripts;
const launch = (root, ...args) =>
  spawnSync(process.execPath, ['scripts/dev.mjs', ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 20000,
    env: { ...process.env, npm_execpath: 'missing-pnpm', BROWSER: 'none' },
  });

test('each addition brings its own command and only that command', async (t) => {
  const root = await project(t);
  assert.equal(scripts(root).dev, undefined);
  await add(root, 'web');
  assert.equal(scripts(root).dev, 'node scripts/dev.mjs');
  assert.equal(scripts(root).web, 'node scripts/dev.mjs web');
  assert.equal(scripts(root).api, undefined);
  await add(root, 'api', 'db', 'auth', 'storage', 'mobile', 'desktop');
  for (const name of ['api', 'db', 'storage', 'ios', 'android', 'desktop'])
    assert.equal(scripts(root)[name], 'node scripts/dev.mjs ' + name);
  const db = json(root, 'packages/db/package.json').devDependencies;
  assert.ok(db['@electric-sql/pglite'] && db['@electric-sql/pglite-socket']);
  assert.ok(existsSync(path.join(root, 'packages/db/src/local.mjs')));
});

test('earlier projects gain commands while customized scripts and files stay', async (t) => {
  const root = await project(t, 'web');
  const edit = (change) => {
    const manifest = json(root, 'package.json');
    change(manifest.scripts);
    writeFileSync(path.join(root, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  };
  const state = json(root, 'anhedral.json');
  // Recreate what the previous release generated, then add a customer command.
  delete state.capabilities.managedFiles['scripts/dev.mjs'];
  writeFileSync(path.join(root, 'anhedral.json'), JSON.stringify(state, null, 2) + '\n');
  rmSync(path.join(root, 'scripts/dev.mjs'));
  edit((all) => {
    all.dev = 'pnpm --filter @workspace/web dev';
    all.web = undefined;
    all.api = 'my own api';
  });
  const bin = fileURLToPath(new URL('../dist/bin.js', import.meta.url));
  const update = spawnSync(process.execPath, [bin, 'stack', 'update', '--offline', '--json'], {
    cwd: root,
    encoding: 'utf8',
    timeout: 60000,
  });
  assert.equal(update.status, 0, update.stdout + update.stderr);
  assert.equal(scripts(root).dev, 'node scripts/dev.mjs');
  assert.equal(scripts(root).web, 'node scripts/dev.mjs web');
  await add(root, 'api');
  assert.equal(scripts(root).api, 'my own api');
  edit((all) => (all.dev = 'my own dev'));
  await add(root, 'desktop');
  assert.equal(scripts(root).dev, 'my own dev');
});

test('an unrelated scripts/dev.mjs is never replaced and does not block additions', async (t) => {
  const root = await project(t);
  mkdirSync(path.join(root, 'scripts'), { recursive: true });
  writeFileSync(path.join(root, 'scripts/dev.mjs'), 'mine\n');
  await add(root, 'web');
  assert.equal(readFileSync(path.join(root, 'scripts/dev.mjs'), 'utf8'), 'mine\n');
  assert.equal(scripts(root).web, undefined);
});

test('the launcher explains missing parts and refuses a port held by another program', async (t) => {
  const root = await project(t, 'api');
  assert.match(launch(root, 'desktop').stderr, /add desktop/);
  assert.match(launch(root, 'other').stderr, /^Use dev, web/);
  const server = createServer().listen(8787, '127.0.0.1');
  const [result] = await Promise.race([
    once(server, 'listening').then(() => ['held']),
    once(server, 'error'),
  ]);
  // Either this test or another program holds the port. Both must be refused.
  assert.ok(result === 'held' || result.code === 'EADDRINUSE');
  t.after(() => server.close());
  const refused = launch(root, 'api');
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /8787 is used by another program/);
});

test('local settings fill blanks and never replace a configured database', async (t) => {
  const root = await project(t, 'api', 'db', 'auth', 'mobile', 'desktop');
  const file = path.join(root, 'apps/api/.dev.vars');
  const own = 'postgresql://me:secret@db.example.invalid/app';
  writeFileSync(file, `DATABASE_URL=${own}\nBETTER_AUTH_SECRET=\nEXTRA=keep\n`);
  // The database command stops before starting anything because the URL is not local.
  const result = launch(root, 'db');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /uses your own database/);
  assert.doesNotMatch(result.stdout + result.stderr, /secret@/);
  const saved = readFileSync(file, 'utf8');
  assert.match(saved, new RegExp(`^DATABASE_URL=${own}$`, 'm'));
  assert.match(saved, /^EXTRA=keep$/m);
  assert.match(saved, /^BETTER_AUTH_SECRET=[0-9a-f]{64}$/m);
  assert.match(saved, /^PUBLIC_APP_URL=http:\/\/localhost:8787$/m);
  assert.match(saved, /^AUTH_TRUSTED_ORIGINS=http:\/\/127\.0\.0\.1:1420,notes-app:\/\/$/m);
  assert.equal(existsSync(path.join(root, '.anhedral/postgres')), false);
});
