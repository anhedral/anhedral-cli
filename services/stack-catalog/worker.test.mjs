import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './worker.mjs';

const path = '/.well-known/openai-apps-challenge';
const call = (pathname, method = 'GET', env = { DIRECTORY_CHALLENGE: 'fixture' }) =>
  worker.fetch(new Request('https://example.test' + pathname, { method }), env);

test('verification is opt-in and scoped to the exact path', async () => {
  assert.equal((await call(path, 'GET', {})).status, 404);
  assert.equal((await call(path + '/')).status, 404);
  assert.equal((await call(path, 'POST')).status, 405);
  assert.equal(await (await call(path, 'HEAD')).text(), '');
  const response = await call(path);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(await response.text(), 'fixture');
  assert.equal((await call('/mcp')).status, 405);
  assert.equal((await call('/')).status, 404);
});
