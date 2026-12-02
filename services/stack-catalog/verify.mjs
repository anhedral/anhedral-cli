import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const url = new URL(process.argv[2]);
const client = new Client({ name: 'anhedral-catalog-check', version: '1.0.0' });
try {
  await client.connect(new StreamableHTTPClientTransport(url));
  const {tools} = await client.listTools();
  assert.deepEqual(tools.map(t => t.name).sort(), ['get_stack_capability', 'get_stack_release']);
  const call = async (name, args) => {
    const result = await client.callTool({name, arguments: args});
    assert.ok(!result.isError, JSON.stringify(result.content));
    return result.structuredContent;
  };
  const release = await call('get_stack_release', {});
  const catalog = await call('get_stack_capability', { version:release.cliVersion });
  const storage = await call('get_stack_capability', { version:release.cliVersion, capability:'storage' });
  assert.ok(catalog.capabilities.includes('storage'));
  assert.ok(storage.requires.includes('auth') && storage.generatedPaths.length > 0);
  const unknown = await client.callTool({name:'get_stack_capability',arguments:{capability:'absent-capability'}});
  assert.equal(unknown.isError,true);
  console.log(JSON.stringify({endpoint:url.href,release:release.cliVersion,plugin:release.pluginVersion,capabilities:catalog.capabilities.length,storage,unknownRejected:true}));
} finally {
  await client.close();
}
