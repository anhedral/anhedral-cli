import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';
import {
  commandArguments,
  globalArguments,
  inlineArguments,
  validateCommand,
} from '../dist/cli-arguments.js';
import { commandDefinition, commandTopic } from '../dist/command-schema.js';
import { commandHelp, STANDARD_USAGE } from '../dist/registry/usage.js';
import { parseInitOptions as parseStandardOptions } from '../dist/index.js';

test('root help is compact and detailed topics render existing examples', () => {
  assert.ok(STANDARD_USAGE.trimEnd().split('\n').length <= 45);
  assert.match(STANDARD_USAGE, /anhedral init my-app/);
  assert.match(STANDARD_USAGE, /Anhedral Stack/);
  assert.match(STANDARD_USAGE, /anhedral add api --dry-run/);
  assert.doesNotMatch(STANDARD_USAGE, /add hono|add expo|--native|--all/);
  assert.match(commandHelp('init'), /Examples:\n  anhedral init my-app/);
  assert.doesNotMatch(STANDARD_USAGE, /deploy|Platform|--api-url|--credential-file/);
  assert.equal(commandHelp('deploy plan'), undefined);
  assert.equal(commandHelp('__proto__'), undefined);
});

test('structured child commands describe completion and positional semantics', () => {
  assert.deepEqual(Object.keys(commandDefinition('stack').children), [
    'update',
    'list',
    'status',
    'doctor',
  ]);
  assert.equal(commandTopic(['ui', 'add']), undefined);
  assert.equal(commandDefinition('add').positional.kind, 'capability');
  assert.deepEqual(commandDefinition('completion').positional.choices, ['bash', 'zsh']);
});

test('init uses the shared positional grammar and preserves its exported option contract', () => {
  const before = parseStandardOptions(['my-app', '--dry-run', '--json', '--skip-install']);
  const after = parseStandardOptions(['--dry-run', '--json', 'my-app', '--skip-install']);
  assert.deepEqual(before, after);
  assert.equal(after.root, path.resolve('my-app'));
  assert.equal(after.initializeGit, true);
  assert.throws(() => parseStandardOptions(['', '--dry-run']), /valid initialization directory/);
  assert.throws(
    () => parseStandardOptions(['my-app', '--dry-run', '--dry-run']),
    /once|duplicate/i,
  );
  assert.throws(() => parseStandardOptions(['my-app', '--git', '--git']), /once|duplicate/i);
  assert.equal(parseStandardOptions(['--dry-run']).initializeGit, false);
  assert.equal(parseStandardOptions(['my-app', '--no-git']).initializeGit, false);
  assert.equal(parseStandardOptions(['--git']).initializeGit, true);
  assert.equal(parseStandardOptions(['--dry-run', '--', '-sample']).root, path.resolve('-sample'));
  assert.throws(() => parseStandardOptions(['one', 'two']), /directory/);
  assert.throws(() => parseStandardOptions(['--git', '--no-git']), /Choose one/);
  assert.throws(() => parseStandardOptions(['--unknown']), /Unknown init option/);
});

test('global, inline and command parsers respect end-of-options', () => {
  const global = globalArguments(['--json', 'init', '--dry-run', '--', '--human', '--cwd=literal']);
  assert.equal(global.json, true);
  assert.equal(global.human, false);
  assert.equal(global.cwd, undefined);
  assert.deepEqual(global.args, ['init', '--dry-run', '--', '--human', '--cwd=literal']);
  assert.deepEqual(inlineArguments('init', ['--target=a.json', '--', '--target=b.json']), [
    '--target',
    'a.json',
    '--',
    '--target=b.json',
  ]);
  const literal = commandArguments('init', ['--dry-run', '--', '--json']);
  assert.deepEqual(literal.positional, ['--json']);
  assert.equal(literal.has('--json'), false);
  assert.equal(globalArguments(['init', '--target', '--json']).json, true);
  assert.throws(() => commandArguments('init', ['--target', '--json']), /Supply a value/);
  assert.equal(globalArguments(['--human', '--non-interactive', 'init']).nonInteractive, true);
  assert.throws(() => globalArguments(['--human', '--json', 'init']), /Choose --json or --human/);
});

test('nested grammar validates before command handlers and preserves family option ordering', () => {
  assert.doesNotThrow(() => validateCommand('stack', ['--offline', 'update', '--dry-run']));
  assert.throws(() => validateCommand('stack', ['status', 'extra']), /no extra arguments/);
  assert.throws(() => validateCommand('stack', []), /Choose stack/);
  assert.throws(() => validateCommand('ui', ['list']), /retired.*shadcn/);
  assert.throws(() => validateCommand('completion', ['fish']), /Choose bash, zsh/);
  assert.throws(
    () => validateCommand('init', ['--skip-install', '--skip-install']),
    /Specify --skip-install once/,
  );
});
