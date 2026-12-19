import assert from 'node:assert/strict';
import test from 'node:test';
import { sourceContainsCredential } from '../assets/security/credential-patterns.mjs';
import { scanText } from '../scripts/secret-scanner.mjs';

const examples = [
  ['report-mcp-token', 'Bearer amcp_' + 'a'.repeat(64)],
  ...['aga_', 'agr_', 'agc_'].map((prefix) => [
    'chatgpt-link-credential',
    'Bearer ' + prefix + 'a'.repeat(41) + '-_',
  ]),
  ['cli-session-token', ['acl_', 'a'.repeat(64)].join('')],
  [
    'device-code',
    JSON.stringify({ device_code: ['device', 'approval', 'synthetic', 'code'].join('-') }),
  ],
  ...['p', 'o', 'u', 's', 'r'].map((kind) => [
    'github-token',
    ['gh', kind, '_', 'b'.repeat(40)].join(''),
  ]),
  ['github-token', ['github', '_pat_', 'c'.repeat(45)].join('')],
  [
    'credentialed-database-uri',
    ['postgresql', '://user:', 'd'.repeat(32), '@db.example.com/app'].join(''),
  ],
  [
    'credentialed-database-uri',
    ['mongodb+srv', '://user:', 'e'.repeat(32), '@db.example.com/app'].join(''),
  ],
  ['credential-assignment', JSON.stringify({ token: 'f'.repeat(40) })],
  ['credential-assignment', JSON.stringify({ access_token: 'z'.repeat(40) })],
  ['credential-assignment', JSON.stringify({ api_key: 'g'.repeat(40) })],
  ['credential-assignment', JSON.stringify({ clientSecret: 'h'.repeat(40) })],
  ['credential-assignment', `const password =\n  '${'i'.repeat(40)}';`],
];

test('release checks reject credential families without logging values', () => {
  for (const [id, material] of examples) {
    assert.ok(
      scanText('source.json', Buffer.from(material)).some((f) => f.pattern === id),
      id,
    );
    // Repeated calls must not inherit RegExp.lastIndex from another caller.
    assert.equal(sourceContainsCredential(Buffer.from(material)), true, id);
    assert.equal(sourceContainsCredential(Buffer.from(material)), true, id);
  }
});
