import { pluginFixture } from './support/plugin-fixture.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, realpathSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const integrity = (bytes) => `sha512-${createHash('sha512').update(bytes).digest('base64')}`;
function candidate() {
  const directory = realpathSync(mkdtempSync(path.join(tmpdir(), 'anhedral-reviewed-artifact-')));
  const cli = Buffer.from('CLI bytes whose identity is pinned by the review');
  const sha256 = createHash('sha256').update(cli).digest('hex');
  const plugin = pluginFixture('1.2.3', integrity(cli), sha256).contents;
  const metadata = {
    schemaVersion: 1,
    name: 'anhedral',
    version: '1.2.3',
    sourceRevision: 'a'.repeat(40),
    filename: 'anhedral-1.2.3.tgz',
    integrity: integrity(cli),
    sha256,
    shasum: createHash('sha1').update(cli).digest('hex'),
    size: cli.length,
    plugin: {
      schemaVersion: 1,
      version: '1.2.3',
      cliVersion: '1.2.3',
      filename: 'anhedral-plugin-1.2.3.zip',
      integrity: integrity(plugin),
      size: plugin.length,
    },
  };
  const file = path.join(directory, 'metadata.json');
  writeFileSync(path.join(directory, metadata.filename), cli);
  writeFileSync(path.join(directory, metadata.plugin.filename), plugin);
  const save = () => {
    writeFileSync(file, JSON.stringify(metadata));
    writeFileSync(path.join(directory, 'plugin-metadata.json'), JSON.stringify(metadata.plugin));
  };
  save();
  const verify = (environment = {}) =>
    spawnSync(process.execPath, ['scripts/release/verify-release-artifact.mjs', file], {
      encoding: 'utf8',
      env: {
        ...process.env,
        ANHEDRAL_EXPECTED_SOURCE_REVISION: 'a'.repeat(40),
        ANHEDRAL_EXPECTED_INTEGRITY: metadata.integrity,
        ANHEDRAL_EXPECTED_PLUGIN_INTEGRITY: integrity(plugin),
        ...environment,
      },
    });
  return { directory, file, metadata, save, verify };
}

for (const failure of [
  'none',
  'missing plugin',
  'changed plugin bytes',
  'rewritten plugin declaration',
  'disagreeing metadata',
  'foreign version',
  'symlink metadata',
  'invalid prerelease',
  'missing framework digest',
  'changed framework digest',
  'missing source revision',
  'forged source revision',
])
  test(`reviewed candidate verification: ${failure}`, () => {
    const fixture = candidate();
    try {
      const plugin = fixture.metadata.plugin;
      if (failure === 'missing framework digest') {
        delete fixture.metadata.sha256;
        fixture.save();
      }
      if (failure === 'changed framework digest') {
        fixture.metadata.sha256 = 'f'.repeat(64);
        fixture.save();
      }
      if (failure === 'missing source revision') {
        delete fixture.metadata.sourceRevision;
        fixture.save();
      }
      if (failure === 'forged source revision') {
        fixture.metadata.sourceRevision = 'b'.repeat(40);
        fixture.save();
      }
      if (failure === 'missing plugin') {
        delete fixture.metadata.plugin;
        writeFileSync(fixture.file, JSON.stringify(fixture.metadata));
      }
      if (failure === 'changed plugin bytes')
        writeFileSync(path.join(fixture.directory, plugin.filename), 'changed');
      if (failure === 'rewritten plugin declaration') {
        const bytes = Buffer.from('substituted plugin');
        writeFileSync(path.join(fixture.directory, plugin.filename), bytes);
        plugin.integrity = integrity(bytes);
        plugin.size = bytes.length;
        fixture.save();
      }
      if (failure === 'disagreeing metadata')
        writeFileSync(
          path.join(fixture.directory, 'plugin-metadata.json'),
          JSON.stringify({ ...plugin, cliVersion: '1.2.4' }),
        );
      if (failure === 'invalid prerelease') {
        fixture.metadata.version = '1.2.3-01';
        fixture.save();
      }
      if (failure === 'foreign version') {
        plugin.version = '1.2.4';
        fixture.save();
      }
      if (failure === 'symlink metadata') {
        const target = path.join(fixture.directory, 'original.json');
        writeFileSync(target, JSON.stringify(fixture.metadata));
        rmSync(fixture.file);
        symlinkSync(target, fixture.file);
      }
      const result = fixture.verify();
      assert.equal(result.status === 0, failure === 'none', result.stderr);
    } finally {
      rmSync(fixture.directory, { recursive: true, force: true });
    }
  });

test('release verification always requires both CLI and plugin archives', () => {
  const fixture = candidate();
  try {
    delete fixture.metadata.plugin;
    writeFileSync(fixture.file, JSON.stringify(fixture.metadata));
    assert.notEqual(fixture.verify().status, 0);
    const result = fixture.verify({
      ANHEDRAL_EXPECTED_PLUGIN_INTEGRITY: '',
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /requires a verified plugin archive/);
  } finally {
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test('matching review hashes cannot admit malformed plugin ZIP bytes', () => {
  const fixture = candidate();
  try {
    const bytes = Buffer.from('not an archive even when exactly reviewed');
    const plugin = fixture.metadata.plugin;
    writeFileSync(path.join(fixture.directory, plugin.filename), bytes);
    plugin.integrity = integrity(bytes);
    plugin.size = bytes.length;
    fixture.save();
    const result = fixture.verify({ ANHEDRAL_EXPECTED_PLUGIN_INTEGRITY: plugin.integrity });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /ZIP|archive|directory/i);
  } finally {
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});
