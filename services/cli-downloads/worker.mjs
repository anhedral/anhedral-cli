// npm first published anhedral on 2026-04-01. Count completed UTC days only.
const day = 86400000;
const first = Date.UTC(2026, 3, 1);
const date = (i) => new Date(first + i * day).toISOString().slice(0, 10);

export async function refresh(store, now = Date.now(), get = fetch) {
  const days = Math.floor((now - first) / day);
  const values = [0];
  for (let i = 0; i < days; i += 365) {
    const end = Math.min(i + 365, days);
    const range = date(i) + ':' + date(end - 1);
    const response = await get('https://api.npmjs.org/downloads/range/' + range + '/anhedral', {
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error('npm HTTP ' + response.status);
    const data = await response.json();
    if (data.package !== 'anhedral' || data.downloads?.length !== end - i) {
      throw new Error('Incomplete npm range');
    }
    for (const row of data.downloads) {
      if (
        row.day !== date(values.length - 1) ||
        !Number.isSafeInteger(row.downloads) ||
        row.downloads < 0
      ) {
        throw new Error('Invalid npm day');
      }
      values.push(values.at(-1) + row.downloads);
    }
  }
  const prior = await store.get('series', 'json');
  if (prior && (prior.length > values.length || prior.at(-1) > values.at(-1))) {
    throw new Error('npm totals regressed');
  }
  await store.put('series', JSON.stringify(values));
  console.log({ days, downloads: values.at(-1) });
}

const number = (n) => n.toLocaleString('en-US');
const label = (i) =>
  new Date(first + i * day).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

export function chart(values, dark) {
  const n = values.length - 1;
  const total = values[n];
  const ink = dark ? '#f0f6fc' : '#1f2328';
  const muted = dark ? '#a8b4c2' : '#59636e';
  const color = dark ? '#52d8c1' : '#087f73';
  const path = values
    .map(
      (v, i) =>
        (i ? 'L' : 'M') +
        (22 + (756 * i) / n).toFixed(1) +
        ' ' +
        (141 - (82 * v) / Math.max(1, total)).toFixed(1),
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="186" viewBox="0 0 800 186" font-family="Arial, sans-serif">
<title>Anhedral CLI — ${number(total)} cumulative npm downloads through ${label(n - 1)}</title>
<defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity=".025"/></linearGradient></defs>
<rect x=".5" y=".5" width="799" height="185" rx="12" fill="${dark ? '#0d1117' : '#ffffff'}" stroke="${dark ? '#30363d' : '#d1d9e0'}"/>
<text x="22" y="35" fill="${ink}" font-size="19" font-weight="bold">CLI downloads on npm</text>
<text x="778" y="37" text-anchor="end" fill="${ink}" font-size="28" font-weight="bold">${number(total)}</text>
<path d="M22 59H778M22 100H778M22 141H778" stroke="${muted}" stroke-opacity=".19" stroke-dasharray="3 4"/>
<path d="${path}V141H22Z" fill="url(#fill)"/>
<path d="${path}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="2.6"/>
<circle cx="778" cy="59" r="4" fill="${color}"/>
<g fill="${muted}" font-size="15"><text x="22" y="168">${label(0)}</text><text x="778" y="168" text-anchor="end">${label(n - 1)}</text></g></svg>`;
}

export default {
  async scheduled(event, env) {
    await refresh(env.DOWNLOADS, event.scheduledTime);
  },
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
    if (!['/', '/light.svg', '/dark.svg', '/weekly.json'].includes(path))
      return new Response(null, { status: 404 });
    const values = await env.DOWNLOADS.get('series', 'json');
    if (!values) return new Response('No snapshot yet', { status: 503 });
    if (path === '/weekly.json') {
      // Preserve the last partial week so the endpoint always matches the README.
      const days = values.length - 1;
      const totals = values.filter((_, i) => i % 7 === 0 || i === days);
      return new Response(request.method === 'HEAD' ? null : JSON.stringify({ days, totals }), {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=1800, must-revalidate',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
    const html = path === '/';
    const body = html
      ? `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Anhedral CLI downloads on npm</title>
<style>body{color-scheme:light dark;background:Canvas;color:CanvasText;font:16px system-ui;margin:10vh auto;padding:16px;max-width:800px}img,input{width:100%;accent-color:#087f73}input{margin:12px 0}a{color:inherit}</style>
<h1>Anhedral CLI</h1><picture><source media="(prefers-color-scheme: dark)" srcset="/dark.svg"><img src="/light.svg" alt="Cumulative npm downloads"></picture>
<input type="range" min="1" max="${values.length - 1}" value="${values.length - 1}" aria-label="Explore downloads by day"><output></output>
<p><a href="https://www.npmjs.com/package/anhedral">anhedral on npm</a> · <a href="https://github.com/anhedral/anhedral-cli">GitHub</a></p>
<script>const data=${JSON.stringify(values)},slider=document.querySelector('input');slider.oninput=()=>{const i=Number(slider.value);document.querySelector('output').textContent=new Date(${first}+(i-1)*86400000).toISOString().slice(0,10)+' · '+data[i].toLocaleString('en-US')+' total · '+(data[i]-data[i-1])+' that day'};slider.oninput()</script></html>`
      : chart(values, path === '/dark.svg');
    return new Response(request.method === 'HEAD' ? null : body, {
      headers: {
        'Content-Type': html ? 'text/html; charset=utf-8' : 'image/svg+xml',
        'Cache-Control': 'public, max-age=1800, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  },
};
