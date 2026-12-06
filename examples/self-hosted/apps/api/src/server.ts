import { serve } from '@hono/node-server';
import app from './index';
import { authConfiguration } from './auth';
import type { AppEnv } from './environment';

const filer = new URL('/uploads/', process.env.FILER_URL);

async function fileRequest(key: string, method: string, body?: ArrayBuffer) {
  const response = await fetch(new URL(key, filer), { method, body, redirect: 'error' });
  if (!response.ok && response.status !== 404) throw Error('File service unavailable');
  return response;
}

const FILES: AppEnv['Bindings']['FILES'] = {
  async get(key) {
    const response = await fileRequest(key, 'GET');
    return response.ok ? response : null;
  },
  async put(key, bytes) {
    const response = await fileRequest(key, 'PUT', bytes);
    if (!response.ok) throw Error('Upload failed');
  },
  async delete(key) {
    await fileRequest(key, 'DELETE');
  },
};
const bindings = { ...authConfiguration.parse(process.env), FILES };

serve({ port: 8787, fetch: (request) => app.fetch(request, bindings) });
