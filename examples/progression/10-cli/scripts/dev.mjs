// CLI-owned launcher for pnpm dev, web, api, db, storage, ios, android and desktop.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect, createServer } from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(import.meta.url);
const root = path.dirname(path.dirname(script));
const at = (...parts) => path.join(root, ...parts);
const has = (app) => existsSync(at('apps', app, 'package.json'));
const windows = process.platform === 'win32';
const webUrl = 'http://localhost:3000';
const apiUrl = 'http://localhost:8787';
const stateFile = at('.anhedral', 'dev.json');
const localDatabase = at('packages', 'db', 'src', 'local.mjs');
const localUser = 'anhedral';

function pnpm(args) {
  const runner = process.env.npm_execpath;
  if (!runner) throw Error('Run this command through pnpm.');
  return /\.[cm]?js$/.test(runner) ? [process.execPath, [runner, ...args]] : [runner, args];
}

function endTree(pid, signal) {
  try {
    if (windows) spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(-pid, signal);
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

// Holds one service in its own process group and ends the group when the launcher
// goes away, even if the launcher was killed.
function supervise(command, args) {
  const child = spawn(command, args, { stdio: ['ignore', 'inherit', 'inherit'] });
  child.once('error', (error) => {
    console.error(error.message);
    process.exit(1);
  });
  child.once('exit', (code) => process.exit(code ?? 1));
  process.once('disconnect', async () => {
    process.on('SIGTERM', () => {});
    endTree(process.pid, 'SIGTERM');
    await delay(3000);
    endTree(process.pid, 'SIGKILL');
  });
}

const children = new Set();

function track(child) {
  children.add(child);
  child.done = new Promise((resolve) => {
    child.once('exit', resolve);
    child.once('error', resolve);
  }).then(() => children.delete(child));
  return child;
}

function service(args, env = {}) {
  const [command, params] = pnpm(args);
  return track(
    spawn(process.execPath, [script, 'supervise', command, ...params], {
      cwd: root,
      env: { ...env, ...process.env },
      detached: !windows,
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    }),
  );
}

let stopping = false;

async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  if (readState()?.pid === process.pid) rmSync(stateFile, { force: true });
  const active = [...children];
  for (const child of active) child.connected ? child.disconnect() : child.kill();
  await Promise.race([Promise.all(active.map((child) => child.done)), delay(5000)]);
  process.exit(code);
}

function readState() {
  try {
    const state = JSON.parse(readFileSync(stateFile, 'utf8'));
    process.kill(state.pid, 0);
    return state;
  } catch {
    return undefined;
  }
}

async function listening(port) {
  const attempt = (host) =>
    new Promise((resolve) => {
      const socket = connect({ port, host });
      const finish = (open) => {
        socket.destroy();
        resolve(open);
      };
      socket.once('connect', () => finish(true));
      socket.once('error', () => finish(false));
    });
  return (await Promise.all(['127.0.0.1', '::1'].map(attempt))).includes(true);
}

async function requireFree(port, name) {
  if (await listening(port))
    throw Error(`Port ${port} is used by another program. Stop it before starting the ${name}.`);
}

async function ready(url, child, name) {
  for (const end = Date.now() + 120000; Date.now() < end; await delay(200)) {
    if (!children.has(child)) throw Error(`The ${name} could not start.`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
      await response.body?.cancel();
      if (response.status < 500) return;
    } catch {
      /* Not listening yet. */
    }
  }
  throw Error(`The ${name} did not respond at ${url}.`);
}

const value = (source, key) =>
  new RegExp(`^${key}=(.*)$`, 'm')
    .exec(source)?.[1]
    .trim()
    .replace(/^(["'])(.*)\1$/, '$2');

async function freeDatabasePort() {
  for (let port = 5488; port < 5588; port++) if (!(await listening(port))) return port;
  const server = createServer().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function localDatabaseUrl() {
  const url = new URL('postgresql://127.0.0.1/postgres');
  url.username = localUser;
  url.port = String(await freeDatabasePort());
  return url.href;
}

function clientOrigins() {
  const origins = [];
  if (has('desktop')) origins.push('http://127.0.0.1:1420');
  if (has('mobile')) {
    const { scheme } = JSON.parse(readFileSync(at('apps/mobile/app.json'), 'utf8')).expo ?? {};
    if (typeof scheme === 'string') origins.push(scheme + '://');
  }
  return origins.join(',');
}

// Fill only the blank settings that have a safe local value. Anything you set stays.
async function environment() {
  const example = at('apps/api/.dev.vars.example');
  if (!has('api') || !existsSync(example)) return {};
  const file = at('apps/api/.dev.vars');
  if (existsSync(file) && !lstatSync(file).isFile())
    throw Error('Expected apps/api/.dev.vars to be a regular file.');
  const template = readFileSync(example, 'utf8');
  const before = existsSync(file) ? readFileSync(file, 'utf8') : template;
  let source = before;
  const defaults = [
    ['PUBLIC_APP_URL', () => (has('web') ? webUrl : apiUrl)],
    ['BETTER_AUTH_SECRET', () => randomBytes(32).toString('hex')],
    ['AUTH_TRUSTED_ORIGINS', clientOrigins],
  ];
  if (existsSync(localDatabase)) defaults.push(['DATABASE_URL', localDatabaseUrl]);
  const added = [];
  for (const [key, create] of defaults) {
    if (value(template, key) === undefined || value(source, key)) continue;
    const setting = await create();
    if (!setting) continue;
    const line = `${key}=${setting}`;
    source =
      value(source, key) === undefined
        ? source.trimEnd() + `\n${line}\n`
        : source.replace(new RegExp(`^${key}=.*$`, 'm'), () => line);
    added.push(key);
  }
  if (added.length) {
    writeFileSync(file, source, { mode: 0o600 });
    console.log(`Added local values to apps/api/.dev.vars: ${added.join(', ')}`);
  }
  const configured = value(source, 'DATABASE_URL');
  const url = configured && URL.parse(configured);
  const local =
    existsSync(localDatabase) &&
    url?.hostname === '127.0.0.1' &&
    url.username === localUser &&
    !url.password;
  return { local: local ? url : undefined, configured: Boolean(configured) };
}

async function startDatabase(url) {
  const port = Number(url.port);
  await requireFree(port, 'local database');
  const child = track(
    spawn(process.execPath, [localDatabase, String(port)], {
      cwd: root,
      // Its own group, so Ctrl+C lets the API finish before the database closes.
      detached: !windows,
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    }),
  );
  await new Promise((resolve, reject) => {
    child.once('message', resolve);
    child.once('exit', () => reject(Error('The local database could not start.')));
  });
  return child;
}

function describe(state) {
  const rows = [
    ['Web', state.web],
    ['API', state.api],
    ['Database', state.database],
    ['Storage', state.storage],
  ].filter(([, text]) => text);
  return rows.map(([name, text]) => '  ' + name.padEnd(10) + text).join('\n');
}

async function startServices(task) {
  const web = has('web') && !['api', 'db'].includes(task);
  const api = has('api') && task !== 'db';
  if (web) await requireFree(3000, 'web app');
  if (api) await requireFree(8787, 'API');
  const { local, configured } = await environment();
  if (task === 'db' && !local) {
    if (existsSync(localDatabase) && configured)
      throw Error('apps/api/.dev.vars uses your own database. Clear DATABASE_URL to run one here.');
    throw Error(
      'This project has no embedded PostgreSQL. Set DATABASE_URL in apps/api/.dev.vars to a development database.',
    );
  }
  const running = [];
  if (local) running.push(await startDatabase(local));
  // The API needs a fixed debugging port. Vite takes the next free one, so it goes second.
  if (api) {
    const child = service(['--dir', 'apps/api', 'dev']);
    running.push(child);
    await ready(apiUrl + '/api/health', child, 'API');
  }
  if (web) {
    const child = service(['--dir', 'apps/web', 'dev']);
    running.push(child);
    await ready(webUrl, child, 'web app');
  }
  const storage = api && /"r2_buckets"/.test(readFileSync(at('apps/api/wrangler.jsonc'), 'utf8'));
  const state = {
    pid: process.pid,
    web: web ? webUrl : undefined,
    api: api ? apiUrl : undefined,
    database: local?.href ?? (api && configured ? 'DATABASE_URL in apps/api/.dev.vars' : undefined),
    storage: storage ? 'apps/api/.wrangler/state' : undefined,
  };
  mkdirSync(path.dirname(stateFile), { recursive: true });
  writeFileSync(stateFile, JSON.stringify(state));
  console.log('\n' + describe(state) + '\n');
  // One stopped service leaves the others half working, so stop them together.
  for (const child of running)
    child.done.then(() => {
      if (stopping) return;
      console.error('A service stopped. Stopping the rest.');
      void stop(1);
    });
}

function openBrowser(url) {
  if (process.env.BROWSER === 'none') return;
  const [command, ...args] =
    process.platform === 'darwin'
      ? ['open', url]
      : windows
        ? ['cmd', '/c', 'start', '', url]
        : ['xdg-open', url];
  const child = spawn(command, args, { stdio: 'ignore', detached: true });
  child.once('error', () => console.log('Open ' + url + ' in your browser.'));
  child.unref();
}

function startClient(task) {
  const api = has('api');
  if (task === 'desktop')
    return service(
      ['--dir', 'apps/desktop', 'dev'],
      api ? { VITE_API_ORIGIN: 'http://127.0.0.1:8787' } : {},
    );
  const manifest = at('apps/mobile/package.json');
  const { dependencies = {} } = JSON.parse(readFileSync(manifest, 'utf8'));
  // Expo Go cannot load custom native modules. Those projects need their own build.
  const native = '@cloudflare/react-native-webrtc' in dependencies;
  // The Android emulator reaches this computer at 10.0.2.2.
  const origin = task === 'android' ? 'http://10.0.2.2:8787' : 'http://127.0.0.1:8787';
  // Keep the terminal attached. Expo reads its keyboard shortcuts from it.
  return track(
    spawn(
      process.execPath,
      [
        createRequire(manifest).resolve('expo/bin/cli'),
        ...(native ? ['run:' + task] : ['start', '--' + task]),
      ],
      {
        cwd: at('apps/mobile'),
        stdio: 'inherit',
        env: { ...(api && { EXPO_PUBLIC_API_ORIGIN: origin }), ...process.env },
      },
    ),
  );
}

async function runClient(task) {
  const child = startClient(task);
  const code = await new Promise((resolve) => {
    child.once('exit', (status) => resolve(status ?? 0));
    child.once('error', () => resolve(1));
  });
  await stop(code);
}

async function showStorage() {
  const load = createRequire(at('apps/api/package.json'));
  const { unstable_readConfig, getPlatformProxy } = load('wrangler');
  const { r2_buckets: buckets = [] } = unstable_readConfig({
    config: at('apps/api/wrangler.jsonc'),
  });
  if (!buckets.length) throw Error('Add storage first: pnpm dlx anhedral@latest add storage');
  // Open only the buckets, without starting the API or its Durable Objects.
  const file = at('.anhedral', 'storage.json');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    JSON.stringify({ name: 'storage', compatibility_date: '2026-10-05', r2_buckets: buckets }),
  );
  const proxy = await getPlatformProxy({
    configPath: file,
    persist: { path: at('apps/api/.wrangler/state/v3') },
    remoteBindings: false,
  });
  try {
    for (const { binding, bucket_name: name } of buckets) {
      const { objects, truncated } = await proxy.env[binding].list({ limit: 100 });
      const count = objects.length + (truncated ? '+' : '');
      console.log(`${name}: ${count} local ${count === '1' ? 'file' : 'files'}`);
      for (const { key, size } of objects) console.log(`  ${key}  ${size} bytes`);
    }
  } finally {
    await proxy.dispose();
    rmSync(file, { force: true });
  }
}

async function main(task = 'dev') {
  const app = { ios: 'mobile', android: 'mobile', desktop: 'desktop', web: 'web', api: 'api' }[
    task
  ];
  if (!app && !['dev', 'db', 'storage'].includes(task))
    throw Error('Use dev, web, api, db, storage, ios, android or desktop.');
  if (app && !has(app)) throw Error(`Add it first: pnpm dlx anhedral@latest add ${app}`);
  if (task === 'storage') return showStorage();
  const client = ['ios', 'android', 'desktop'].includes(task);
  const parent = process.ppid;
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => void stop());
  // pnpm can be killed without passing the signal on.
  if (!windows)
    setInterval(() => {
      if (process.ppid !== parent) void stop();
    }, 1000).unref();

  const state = readState();
  if (state && !client) {
    console.log('Already running\n' + describe(state));
    if (task === 'web' && state.web) openBrowser(state.web);
    if (
      (task === 'web' && !state.web) ||
      (['dev', 'api'].includes(task) && !state.api && has('api'))
    )
      throw Error('Only some services are running. Stop them, then run this again.');
    return;
  }
  if (state && has('api') && !state.api)
    throw Error('The API is not running. Stop the other command, then run this again.');
  if (client) {
    if (!state && has('api')) await startServices('api');
    return runClient(task);
  }
  if (has('web') || has('api')) await startServices(task);
  else if (task === 'dev') {
    // A project with one app and no services runs that app.
    const only = has('desktop') ? 'desktop' : undefined;
    if (!only) throw Error('Nothing to run yet. Add web or api, or use pnpm ios or pnpm android.');
    return runClient(only);
  }
  if (task === 'web') openBrowser(webUrl);
}

const [task, ...args] = process.argv.slice(2);

if (task === 'supervise') supervise(args[0], args.slice(1));
else
  main(task).catch((error) => {
    console.error(error.message);
    void stop(1);
  });
