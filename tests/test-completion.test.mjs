import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { completionScript } from '../dist/completion.js';

const root = mkdtempSync(path.join(tmpdir(), 'anhedral-completion-'));
const bash = path.join(root, 'completion.bash'),
  zsh = path.join(root, 'completion.zsh');
writeFileSync(bash, completionScript('bash'));
writeFileSync(zsh, completionScript('zsh'));
for (const shell of ['bash', 'zsh'])
  writeFileSync(path.join(root, shell + '-platform'), completionScript(shell, 'anhedral-platform'));
const quote = (value) => "'" + value.replaceAll("'", "'\"'\"'") + "'";
const available = (shell) => spawnSync(shell, ['-c', ':']).status === 0;
const hasBash = available('bash'),
  hasZsh = available('zsh');
function run(shell, args, body = '') {
  const source =
    args[0] === 'anhedral-platform'
      ? path.join(root, shell + '-platform')
      : shell === 'bash'
        ? bash
        : zsh;
  const handler = args[0] === 'anhedral-platform' ? '_anhedral_platform' : '_anhedral';
  const setup =
    shell === 'bash'
      ? `COMP_WORDS=(${args.map(quote).join(' ')}); COMP_CWORD=$((${args.length}-1)); ${handler}; printf '%s\\n' "\${COMPREPLY[@]}"`
      : `compdef() { :; }; compadd() { print -rl -- "\${matches[@]}"; }; _files() { print -r -- "files:$*"; }; source "$1"; words=(${args.map(quote).join(' ')}); CURRENT=${args.length}; ${handler}`;
  const result = spawnSync(
    shell,
    ['-c', `${shell === 'bash' ? 'source "$1"; ' : ''}${body}${setup}`, '--', source],
    {
      cwd: root,
      encoding: 'utf8',
      timeout: 5000,
      env: { ...process.env, HOME: root, CI: '1' },
    },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trimEnd().split('\n').filter(Boolean);
}

test.after(() => rmSync(root, { recursive: true, force: true }));
test('scripts are static shell source with deterministic output', () => {
  assert.equal(completionScript('bash'), completionScript('bash'));
  for (const shell of ['bash', 'zsh']) {
    const script = completionScript(shell);
    assert.doesNotMatch(script, /\beval\b|\bcurl\b|\bwget\b|\banhedral (?:whoami|login|source)\b/);
  }
});
test('generated scripts pass native syntax validation', () => {
  for (const [shell, file, installed] of [
    ['bash', bash, hasBash],
    ['zsh', zsh, hasZsh],
  ]) {
    if (!installed) continue;
    const result = spawnSync(shell, ['-n', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  }
});
test(
  'Bash completes commands and nested verbs through preceding options',
  { skip: !hasBash },
  () => {
    assert.ok(run('bash', ['anhedral', '']).includes('init'));
    assert.ok(run('bash', ['anhedral-platform', '--quiet', 'source', 'u']).includes('upload'));
    assert.ok(
      run('bash', [
        'anhedral-platform',
        'deploy',
        '--api-url',
        'https://example.test',
        'p',
      ]).includes('plan'),
    );
    assert.deepEqual(run('bash', ['anhedral-platform', 'help', 'source', 'u']), ['upload']);
  },
);
test('Bash completes capabilities and avoids consumed names', { skip: !hasBash }, () => {
  assert.deepEqual(run('bash', ['anhedral', 'add', 'back']), ['backend']);
  assert.deepEqual(run('bash', ['anhedral', 'add', '']), [
    'web',
    'mobile',
    'desktop',
    'web-extension',
    'cli',
    'api',
    'db',
    'auth',
    'backend',
    'storage',
    'payment',
    'in-app-purchases',
    'client-sync',
    'rtc',
  ]);
  assert.deepEqual(run('bash', ['anhedral', 'add', 'backend', 'back']), []);
  assert.ok(!run('bash', ['anhedral', '']).includes('ui'));
  assert.deepEqual(run('bash', ['anhedral', 'completion', 'z']), ['zsh']);
});
test(
  'Bash exposes contextual flags, aliases and excludes used/conflicting flags',
  { skip: !hasBash },
  () => {
    const prepare = run('bash', ['anhedral-platform', 'deploy', 'prepare', '--']);
    assert.ok(prepare.includes('--api-url'));
    assert.ok(!prepare.includes('--manifest'));
    assert.ok(!run('bash', ['anhedral', 'init', '--git', '--']).includes('--no-git'));
    assert.ok(run('bash', ['anhedral', 'init', '-']).includes('-c'));
  },
);
test(
  'Bash completes file/directory values preserving spaces and inline prefixes',
  { skip: !hasBash },
  () => {
    mkdirSync(path.join(root, 'project directory'));
    writeFileSync(path.join(root, 'manifest file.json'), '{}');
    assert.deepEqual(run('bash', ['anhedral', '--cwd', 'project']), ['project directory']);
    assert.deepEqual(run('bash', ['anhedral', '-c', 'project']), ['project directory']);
    assert.deepEqual(run('bash', ['anhedral', 'init', 'project']), ['project directory']);
    assert.deepEqual(
      run('bash', ['anhedral-platform', 'deploy', 'plan', '--manifest', 'manifest']),
      ['manifest file.json'],
    );
    assert.deepEqual(run('bash', ['anhedral-platform', 'whoami', '--credential-file=manifest']), [
      '--credential-file=manifest file.json',
    ]);
    assert.deepEqual(
      run('bash', ['anhedral-platform', 'deploy', 'plan', '--manifest', '=', 'manifest']),
      ['manifest file.json'],
    );
  },
);
test(
  'Bash does not complete options after separator or execute command-shaped input',
  { skip: !hasBash },
  () => {
    assert.deepEqual(run('bash', ['anhedral', 'init', '--', '--j']), []);
    assert.deepEqual(
      run('bash', [
        'anhedral-platform',
        'source',
        '--api-url',
        '$(touch completion-executed)',
        'u',
      ]),
      ['upload'],
    );
    assert.equal(existsSync(path.join(root, 'completion-executed')), false);
  },
);
test('zsh completes nested verbs, values and contextual flags', { skip: !hasZsh }, () => {
  assert.deepEqual(run('zsh', ['anhedral-platform', '--quiet', 'source', 'u']), ['upload']);
  assert.deepEqual(run('zsh', ['anhedral', 'add', 'back']), ['backend']);
  assert.ok(!run('zsh', ['anhedral', '']).includes('ui'));
  const prepare = run('zsh', ['anhedral-platform', 'deploy', 'prepare', '--']);
  assert.ok(prepare.includes('--api-url'));
  assert.ok(!prepare.includes('--manifest'));
  assert.ok(
    run('zsh', ['anhedral', '--cwd', 'project']).some((value) => value.startsWith('files:-/')),
  );
});

for (const shell of ['bash', 'zsh']) {
  test(
    `${shell} completes project commands and operation-specific options offline`,
    { skip: !available(shell) },
    () => {
      assert.ok(!run(shell, ['anhedral', '']).includes('projects'));
      assert.ok(run(shell, ['anhedral-platform', '']).includes('projects'));
      assert.deepEqual(run(shell, ['anhedral-platform', 'projects', '']), ['list', 'create']);
      assert.deepEqual(run(shell, ['anhedral-platform', 'help', 'projects', 'c']), ['create']);
      assert.deepEqual(
        run(shell, ['anhedral-platform', 'projects', '--team', 'fixture-team', 'l']),
        ['list'],
      );
      const create = run(shell, ['anhedral-platform', 'projects', 'create', '--']);
      assert.ok(create.includes('--name'));
      assert.ok(create.includes('--link'));
      assert.ok(!create.includes('--cursor'));
      const list = run(shell, ['anhedral-platform', 'projects', 'list', '--']);
      assert.ok(list.includes('--limit'));
      assert.ok(!list.includes('--name'));
    },
  );
}
