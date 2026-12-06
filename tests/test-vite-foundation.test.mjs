import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as sdk from '../dist/index.js';

function generated(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'anhedral-vite-source-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = path.join(base, 'app');
  const result = spawnSync(
    process.execPath,
    ['dist/bin.js', 'init', root, '--skip-install', '--catalog-pins', '--no-git', '--json'],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr);
  const web = spawnSync(
    process.execPath,
    [path.resolve('dist/bin.js'), 'add', 'web', '--skip-install', '--catalog-pins'],
    { cwd: root, encoding: 'utf8' },
  );
  assert.equal(web.status, 0, web.stderr);
  return root;
}
test('the SDK exposes one foundation and removes the legacy scaffold API', () => {
  assert.equal(typeof sdk.scaffoldAnhedralStack, 'function');
  for (const name of [
    'scaffoldStandardProject',
    'parseStandardOptions',
    'STANDARD_PRODUCTS',
    'STANDARD_USAGE',
  ])
    assert.equal(name in sdk, false, name);
});
test('generated web apps use Vite with editable Worker configuration', (t) => {
  const root = generated(t);
  const web = JSON.parse(readFileSync(path.join(root, 'apps/web/package.json'), 'utf8'));
  assert.equal(web.scripts.dev, 'vite dev --host 0.0.0.0 --port 3000');
  assert.equal(web.scripts.build, 'vite build');
  assert.equal(web.scripts.preview, 'vite preview --host 0.0.0.0 --port 3000');
  assert.equal(web.scripts.deploy, 'wrangler deploy');
  const turbo = JSON.parse(readFileSync(path.join(root, 'turbo.json'), 'utf8'));
  assert.ok(turbo.tasks.build.outputs.includes('.wrangler/deploy/config.json'));
  assert.equal(existsSync(path.join(root, 'apps/web/vite.config.ts')), true);
  assert.equal(existsSync(path.join(root, 'apps/api')), false);
  for (const file of ['scripts/oj.mjs', 'scripts/oj-runtime.json', 'scripts/OJ.LICENSE'])
    assert.equal(existsSync(path.join(root, file)), false, file);
  assert.doesNotMatch(readFileSync(path.join(root, '.gitignore'), 'utf8'), /\.oj-cache/);
});
