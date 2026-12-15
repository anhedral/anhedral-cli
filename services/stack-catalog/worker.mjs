import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';

const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const version = z.string().max(40).regex(versionPattern).optional()
  .describe('Published stable CLI version. Omit to use the npm latest release.');
const repo = 'https://github.com/anhedral/anhedral-cli';
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

async function readPublicJson(url, ttl) {
  const response = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': 'anhedral-stack-catalog' },
    cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': ttl, '400-499': 30, '500-599': 0 } },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(response.status === 404
    ? 'No published catalog or release metadata was found for that version.'
    : 'The public release source is temporarily unavailable.');
  return response.json();
}

async function publishedRelease(requested) {
  const npm = await readPublicJson('https://registry.npmjs.org/anhedral/' + (requested ?? 'latest'), requested ? 3600 : 120);
  const v = npm.version;
  if (npm.name !== 'anhedral' || !versionPattern.test(v) || (requested && v !== requested))
    throw new Error('Unexpected public package identity.');
  const base = repo + '/releases/download/v' + v;
  const metadata = await readPublicJson(base + '/metadata.json', 3600);
  const tarball = 'https://registry.npmjs.org/anhedral/-/anhedral-' + v + '.tgz';
  const plugin = metadata.plugin;
  if (metadata.name !== 'anhedral' || metadata.version !== v || !/^[0-9a-f]{40}$/.test(metadata.sourceRevision)
      || metadata.integrity !== npm.dist?.integrity || !/^sha512-/.test(metadata.integrity)
      || npm.dist.tarball !== tarball || (npm.gitHead && npm.gitHead !== metadata.sourceRevision)
      || plugin?.version !== v || plugin.cliVersion !== v || plugin.filename !== 'anhedral-plugin-' + v + '.zip'
      || !/^sha512-/.test(plugin.integrity)) throw new Error('Published release sources do not agree.');
  return { cliVersion: v, pluginVersion: plugin.version, sourceRevision: metadata.sourceRevision,
    cliPackage: tarball, cliIntegrity: npm.dist.integrity, pluginZip: base + '/' + plugin.filename,
    pluginIntegrity: plugin.integrity, releaseMetadata: base + '/metadata.json' };
}

function output(record) {
  return { content: [{ type: 'text', text: JSON.stringify(record) }], structuredContent: record };
}

function createServer() {
  const server = new McpServer({ name: 'anhedral-stack-catalog', version: '1.0.0' });
  server.registerTool('get_stack_release', {
    description: 'Get the published Anhedral CLI and matching plugin release, artifact links and integrity.',
    inputSchema: { version }, annotations,
  }, async ({ version }) => output(await publishedRelease(version)));
  server.registerTool('get_stack_capability', {
    description: 'Inspect a named addition or list available additions in the published default-target stack catalog. Generated file targets do not establish live hosting admission.',
    inputSchema: { version, capability: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/).optional() }, annotations,
  }, async ({ version, capability }) => {
    const release = await publishedRelease(version);
    const catalogUrl = 'https://raw.githubusercontent.com/anhedral/anhedral-cli/' + release.sourceRevision + '/plugin/references/stack-registry.json';
    const catalog = await readPublicJson(catalogUrl, 3600);
    if (catalog.id !== 'anhedral-stack' || catalog.cliVersion !== release.cliVersion || !catalog.additions)
      throw new Error('This release has no compatible additions catalog.');
    const info = { cliVersion: release.cliVersion, catalogUrl, target: 'default', hostingAdmission: 'Not specified by the additions catalog' };
    if (!capability) return output({ ...info, capabilities: Object.keys(catalog.additions).sort() });
    if (!Object.hasOwn(catalog.additions, capability)) throw new Error('Unknown capability. Omit capability to list available additions.');
    const { name, requires, targets } = catalog.additions[capability];
    return output({ ...info, capability, name, requires, generatedPaths: targets });
  });
  return server;
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/.well-known/openai-apps-challenge' && env?.DIRECTORY_CHALLENGE) {
      if (!['GET', 'HEAD'].includes(request.method)) {
        return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
      }
      return new Response(request.method === 'HEAD' ? null : env.DIRECTORY_CHALLENGE, {
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
    if (pathname !== '/mcp') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
    const server = createServer();
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    try {
      await server.connect(transport);
      return await transport.handleRequest(request);
    } finally {
      await server.close();
    }
  },
};
