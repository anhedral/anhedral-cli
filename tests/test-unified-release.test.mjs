import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { channel, verify } from '../scripts/release/unified.mjs';

test('release channels never promote latest', () => {
  assert.equal(channel('0.30.0-rc.1'), 'next');
  assert.equal(channel('0.30.0-next.2'), 'next');
  assert.equal(channel('0.30.1'), 'candidate');
  for (const version of [
    'latest',
    '0.28.0',
    '0.30.0-beta',
    '0.30.00',
    '0.30.0-rc.0',
    '0.30.0\nlatest',
    '../0.30.0',
  ])
    assert.throws(() => channel(version));
  assert.throws(() => verify('.', '../0.30.0', 'ignored'), { code: 'ERR_ASSERTION' });
});
test('only the unified artifact reaches npm after validation', () => {
  const release = parse(
    readFileSync(new URL('../.github/workflows/release.yml', import.meta.url), 'utf8'),
  );
  const caller = parse(
    readFileSync(new URL('../.github/workflows/release-on-main.yml', import.meta.url), 'utf8'),
  );
  assert.equal(caller.jobs.release.with.framework_version, '${{ inputs.framework_version }}');
  const { publish, verify: legacy } = release.jobs;
  assert.match(legacy.if, /inputs.finalize_only/);
  assert.match(publish.if, /inputs.finalize_only != true/);
  assert.equal(publish.environment, 'npm');
  const commands = publish.steps.map((step) => step.run ?? '').join('\n');
  assert.match(
    commands,
    /unified\.mjs .+\$EXPECTED[\s\S]+preflight[\s\S]+npm publish .+--tag "\$CHANNEL"[\s\S]+check-release-registry\.mjs verify/,
  );
  assert.doesNotMatch(commands, /--tag latest|dist-tag/);
});
