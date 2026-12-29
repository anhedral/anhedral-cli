import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function channel(version) {
  assert.match(version, /^0\.30\.(0|[1-9]\d*)(?:-(next|rc)\.[1-9]\d*)?$/);
  return version.includes('-') ? 'next' : 'candidate';
}

export function verify(dir, version, expected) {
  const tag = channel(version);
  const file = 'anhedral-' + version + '.tgz';
  const archive = join(dir, file);
  const integrity = 'sha512-' + createHash('sha512').update(readFileSync(archive)).digest('base64');
  assert.equal(integrity, expected, 'Archive differs from the approved framework build');
  const tar = (...args) => execFileSync('tar', args, { encoding: 'utf8' });
  const files = tar('-tzf', archive).trim().split('\n');
  assert.equal(new Set(files).size, files.length);
  for (const path of files) {
    assert.ok(
      path.startsWith('package/') &&
        !path.includes('\\') &&
        !path
          .split('/')
          .some((part) => part === '..' || part === '.git' || part.startsWith('.env')),
      path,
    );
  }
  for (const line of tar('-tvzf', archive).trim().split('\n'))
    assert.ok(line.startsWith('-'), 'Only regular files are allowed');
  const read = (path) => JSON.parse(tar('-xOzf', archive, 'package/' + path));
  const pkg = read('package.json');
  assert.equal(pkg.name, 'anhedral');
  assert.equal(pkg.version, version);
  assert.equal(pkg.private, false);
  assert.equal(pkg.license, 'Apache-2.0');
  assert.equal(pkg.repository.url, 'git+https://github.com/anhedral/anhedral-cli.git');
  assert.equal(pkg.scripts, undefined);
  assert.deepEqual(pkg.publishConfig, {
    access: 'public',
    tag,
    registry: 'https://registry.npmjs.org/',
  });
  assert.deepEqual(pkg.bin, { anhedral: 'internal/cli/bin.mjs' });
  for (const key of ['.', './server', './ui', './config']) assert.ok(pkg.exports[key], key);
  for (const path of [
    'LICENSE',
    'NOTICE',
    'README.md',
    pkg.bin.anhedral,
    ...Object.values(pkg.exports)
      .filter((value) => !value.includes('*'))
      .map((value) => value.replace(/^\.\//, '')),
  ])
    assert.ok(files.includes('package/' + path), path);
  for (const template of ['template', 'workspace-template'])
    assert.equal(read(template + '/package.json').dependencies.anhedral, version);
  return { name: pkg.name, version, integrity, file, tag };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , dir, version, expected] = process.argv;
  const result = verify(dir, version, expected);
  writeFileSync(join(dir, 'metadata.json'), JSON.stringify(result));
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `tag=${result.tag}\nfile=${result.file}\n`);
  console.log(result);
}
