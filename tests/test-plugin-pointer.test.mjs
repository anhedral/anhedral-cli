import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, mkdirSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('legacy CLI build preserves the independently reviewed plugin and marketplace pins', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'anhedral-plugin-pointer-'));
  const write = (name, value) => {
    const target = path.join(root, name);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, value);
  };
  const version = '0.18.0';
  try {
    write('package.json', JSON.stringify({ type: 'module' }));
    write('scripts/build/prepare-cli.mjs', readFileSync('scripts/build/prepare-cli.mjs'));
    write(
      'scripts/checks/repository-boundaries.mjs',
      'export function checkRepositoryBoundary() {}\n',
    );
    write('dist/bin.js', '#!/usr/bin/env node\n');
    write('dist/version.js', `export const GENERATOR_VERSION = '${version}';`);
    write(
      'dist/composition/catalog.js',
      `export const ANHEDRAL_STACK = {id:'anhedral-stack',name:'Anhedral Stack',additions:{backend:{},storage:{},payment:{}}};`,
    );
    const isolated = [
      'plugin/plugin.json',
      'plugin/.claude-plugin/plugin.json',
      '.agents/plugins/marketplace.json',
      '.claude-plugin/marketplace.json',
      'plugin/references/framework.json',
    ];
    for (const file of isolated) write(file, readFileSync(file));
    write('LICENSE', 'fixture license');
    write('README.md', '## Anhedral CLI workflow\n\nFixture guide.\n\n## Development evidence\n');
    for (const name of ['stack-architecture', 'web-ui', 'stack-additions'])
      write(`assets/stack-guides/${name}.md`, 'fixture guide\n');
    execFileSync(process.execPath, [path.join(root, 'scripts/build/prepare-cli.mjs')], {
      cwd: root,
    });
    for (const file of isolated)
      assert.deepEqual(readFileSync(path.join(root, file)), readFileSync(file), file);
    assert.equal(existsSync(path.join(root, 'plugin/references/stack-registry.json')), false);
    const registry = JSON.parse(
      readFileSync(path.join(root, 'assets/stack-guides/stack-registry.json')),
    );
    assert.equal(registry.id, 'anhedral-stack');
    assert.equal(registry.cliVersion, version);
    assert.deepEqual(Object.keys(registry.additions).sort(), ['backend', 'payment', 'storage']);
    assert.equal(registry.items, undefined);
    for (const name of ['native-ui.md', 'anhedral-stack.md'])
      assert.equal(existsSync(path.join(root, 'plugin/references', name)), false);
    // No Git repository or remote exists in this fixture; preparation is local only.
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
