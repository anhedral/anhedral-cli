import assert from 'node:assert/strict';
import test from 'node:test';
import worker, { refresh } from './worker.mjs';

function fixture() {
  let series = [0, 2];
  return {
    async get() {
      return series;
    },
    async put(key, value) {
      assert.equal(key, 'series');
      series = JSON.parse(value);
    },
  };
}

test('counts each complete UTC day once across npm range boundaries', async () => {
  const store = fixture();
  const urls = [];
  await refresh(store, Date.UTC(2027, 3, 2), async (url) => {
    urls.push(url);
    const [from, to] = url.split('/').at(-2).split(':').map(Date.parse);
    const downloads = [];
    for (let d = from; d <= to; d += 86400000)
      downloads.push({ day: new Date(d).toISOString().slice(0, 10), downloads: 2 });
    return Response.json({ package: 'anhedral', downloads });
  });
  assert.equal(urls.length, 2);
  assert.equal((await store.get()).at(-1), 732);
});

test('keeps the snapshot after missing, misdated or regressing npm data', async () => {
  const store = fixture();
  for (const downloads of [
    [],
    [{ day: '2026-04-02', downloads: 3 }],
    [{ day: '2026-04-01', downloads: 1 }],
  ]) {
    await assert.rejects(
      refresh(store, Date.UTC(2026, 3, 2), async () =>
        Response.json({ package: 'anhedral', downloads }),
      ),
    );
    assert.deepEqual(await store.get(), [0, 2]);
  }
});

test('serves script-free SVG in both themes and a separate interactive page', async () => {
  const env = { DOWNLOADS: fixture() };
  const request = (path) => worker.fetch(new Request('https://example.com/' + path), env);
  for (const path of ['dark.svg', 'light.svg']) {
    const response = await request(path);
    assert.equal(response.headers.get('content-type'), 'image/svg+xml');
    const svg = await response.text();
    assert.match(svg, /2 cumulative npm downloads through Apr 1, 2026/);
    assert.doesNotMatch(svg, /<script/);
  }
  assert.match(await (await request('')).text(), /type="range"/);
  assert.equal((await request('unknown')).status, 404);
});

test('weekly snapshot includes the latest day exactly once with public read access', async () => {
  for (const days of [1, 7, 8, 14, 260]) {
    const values = Array.from({ length: days + 1 }, (_, i) => i * 3);
    const env = { DOWNLOADS: { get: async () => values } };
    const url = 'https://example.com/weekly.json';
    const response = await worker.fetch(new Request(url), env);
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    assert.equal(response.headers.get('content-type'), 'application/json');
    const snapshot = await response.json();
    assert.equal(snapshot.days, days);
    assert.equal(snapshot.totals.length, Math.ceil(days / 7) + 1);
    assert.deepEqual(
      snapshot.totals,
      Array.from({ length: Math.ceil(days / 7) + 1 }, (_, i) => Math.min(7 * i, days) * 3),
    );
    assert.equal(await (await worker.fetch(new Request(url, { method: 'HEAD' }), env)).text(), '');
  }
});
