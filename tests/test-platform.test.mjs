import assert from 'node:assert/strict';
import test from 'node:test';
import {
  realpath,
  mkdtemp,
  writeFile,
  mkdir,
  symlink,
  stat,
  rm,
  readFile,
  open,
  rename,
} from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runPlatformCommand } from '../dist/platform/command.js';
import { platformOrigin, readPrivate, writePrivate } from '../dist/platform/state.js';
import { anchoredDirectory, packageSource } from '../dist/platform/source.js';
import { unpackSource } from '../dist/contracts/source-bundle.js';
test('CLI login stores device and access secrets without output and rejects redirects/origin changes', async () => {
  let state = null;
  const store = {
    read: async () => state,
    write: async (v) => {
      state = v;
    },
    clear: async () => {
      state = null;
    },
  };
  const log = console.log,
    err = console.error,
    output = [];
  console.log = (v) => output.push(v);
  console.error = () => {};
  const device = {
    device_code: ['private', 'device', 'code', '123456789'].join('-'),
    user_code: 'ABCD-EFGH',
    verification_uri: 'https://platform.example.test/desktop/connect?client=cli',
    verification_uri_complete:
      'https://platform.example.test/desktop/connect?client=cli&user_code=ABCD-EFGH',
    expires_in: 300,
    interval: 1,
  };
  const token = 'acl_' + 'a'.repeat(64);
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    assert.equal(init.redirect, 'error');
    return Response.json(
      url.endsWith('/code')
        ? device
        : { protocol: 1, token, expiresAt: new Date(Date.now() + 3600000).toISOString() },
    );
  };
  const run = (args) =>
    runPlatformCommand(
      'login',
      [...args, '--api-url', 'https://platform.example.test'],
      { json: true },
      { store, fetch, sleep: async () => {} },
    );
  try {
    await run(['--start']);
    assert.equal(state.device.device_code, device.device_code);
    assert.ok(!output.join('').includes(device.device_code));
    await run(['--resume']);
    assert.equal(state.token, token);
    assert.ok(!output.join('').includes(token));
    assert.equal(calls.length, 2);
    await assert.rejects(
      runPlatformCommand(
        'whoami',
        ['--api-url', 'https://different.example'],
        { json: true },
        { store, fetch },
      ),
      /selected API/,
    );
    assert.equal(calls.length, 2);
    assert.throws(() => platformOrigin('http://example.com'));
    assert.throws(() => platformOrigin('https://user:secret@example.com'));
    assert.throws(() => platformOrigin('https://example.com/path'));
  } finally {
    console.log = log;
    console.error = err;
  }
});
test('private state rejects insecure files and symlinks; source excludes secrets, generated files and nested gitignored files', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'anhedral-source-client-')));
  try {
    const path = join(root, 'private', 'state.json');
    await writePrivate(path, { value: 1 });
    assert.equal((await stat(path)).mode & 0o777, 0o600);
    assert.deepEqual(await readPrivate(path), { value: 1 });
    await symlink(path, join(root, 'alias'));
    await assert.rejects(readPrivate(join(root, 'alias')), /0600/);
    await writeFile(
      join(root, 'anhedral.json'),
      JSON.stringify({ setup: { cliVersion: '0.17.0' } }),
    );
    await writeFile(join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 9\n');
    await writeFile(join(root, '.env.production'), 'SECRET=hidden');
    await writeFile(join(root, '.gitignore'), 'private/\nalias\nignored.txt\n*.local\n');
    await writeFile(join(root, 'ignored.txt'), 'skip');
    await mkdir(join(root, 'src'));
    await writeFile(join(root, 'src', '.gitignore'), '*.local\n!keep.local\n');
    await writeFile(join(root, 'src', 'kept.ts'), 'export const value=1;');
    await writeFile(join(root, 'src', 'skip.local'), 'skip');
    await writeFile(join(root, 'src', 'keep.local'), 'kept');
    await mkdir(join(root, 'apps', 'web', '.tanstack'), { recursive: true });
    await mkdir(join(root, 'apps', 'web', 'src'), { recursive: true });
    await writeFile(join(root, 'apps', 'web', '.tanstack', 'cache.json'), '{}');
    await writeFile(join(root, 'apps', 'web', 'worker-configuration.d.ts'), 'generated');
    await writeFile(join(root, 'apps', 'web', 'src', 'routeTree.gen.ts'), 'export {};');
    await mkdir(join(root, 'apps', 'web', 'src', 'routes'), { recursive: true });
    await writeFile(
      join(root, 'apps', 'web', 'src', 'routes', 'index.tsx'),
      'export const page = 1;',
    );
    await writeFile(join(root, 'apps', 'web', 'src', 'router.tsx'), 'export const router = 1;');
    let source = await packageSource(root),
      files = await unpackSource(source.archive, true);
    assert.ok(files.has('src/kept.ts'));
    assert.equal(files.has('apps/web/src/routeTree.gen.ts'), false);
    assert.ok(files.has('apps/web/src/routes/index.tsx'));
    assert.ok(files.has('apps/web/src/router.tsx'));
    const stableArchive = source.archive;
    await writeFile(
      join(root, 'apps', 'web', 'src', 'routeTree.gen.ts'),
      'export const regenerated = true;',
    );
    source = await packageSource(root);
    assert.deepEqual(
      source.archive,
      stableArchive,
      'route generation must not change the sealed source',
    );
    await writeFile(
      join(root, 'apps', 'web', 'src', 'routes', 'index.tsx'),
      'export const page = 2;',
    );
    assert.notDeepEqual(
      (await packageSource(root)).archive,
      stableArchive,
      'authored routes remain part of source integrity',
    );
    assert.equal(files.has('apps/web/.tanstack/cache.json'), false);
    assert.equal(files.has('apps/web/worker-configuration.d.ts'), false);
    assert.ok(files.has('src/keep.local'));
    for (const path of ['.env.production', 'ignored.txt', 'src/skip.local', 'private/state.json'])
      assert.equal(files.has(path), false);
    await symlink(join(root, 'anhedral.json'), join(root, 'unsafe'));
    await assert.rejects(packageSource(root), /symbolic/);
    await rm(join(root, 'unsafe'));
    await writeFile(join(root, 'source-secret.txt'), '-----BEGIN ' + 'PRIVATE KEY-----\nfixture');
    await assert.rejects(packageSource(root), /credential/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test(
  'an open source directory retains its identity across a local rename',
  { skip: !['linux', 'darwin'].includes(process.platform) },
  async (t) => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'anhedral-directory-')));
    t.after(() => rm(root, { recursive: true, force: true }));
    const before = join(root, 'before');
    await mkdir(before);
    await writeFile(join(before, 'file.txt'), 'original');
    const handle = await open(before, 'r');
    try {
      const anchored = await anchoredDirectory(handle);
      await rename(before, join(root, 'after'));
      assert.equal(await readFile(join(anchored, 'file.txt'), 'utf8'), 'original');
    } finally {
      await handle.close();
    }
  },
);

test('self-hosted upload keeps authored data and omits both Compose mounts without gitignore', async (t) => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'anhedral-compose-source-')));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 9');
  for (const dir of ['postgres', 'seaweedfs', 'fixtures']) {
    await mkdir(join(root, 'data', dir), { recursive: true });
    await writeFile(join(root, 'data', dir, 'file'), 'fixture');
  }
  for (const hosting of ['managed', 'self-hosted']) {
    await writeFile(
      join(root, 'anhedral.json'),
      JSON.stringify({ standard: { hosting }, setup: { cliVersion: '0.25.0' } }),
    );
    const { paths } = await packageSource(root);
    assert.ok(paths.includes('data/fixtures/file'));
    for (const dir of ['postgres', 'seaweedfs'])
      assert.equal(paths.includes('data/' + dir + '/file'), hosting === 'managed');
  }
});
