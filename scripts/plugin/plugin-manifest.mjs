import assert from 'node:assert/strict';

/** Claude Code reads `.claude-plugin/plugin.json`; both manifests must describe one release. */
export function validateClaudePluginManifest(manifest, codexManifest, { legacy = false } = {}) {
  const { keywords, ...identity } = manifest;
  assert.deepEqual(
    identity,
    {
      name: 'anhedral',
      ...(legacy && 'displayName' in identity ? { displayName: 'Anhedral' } : {}),
      version: codexManifest.version,
      description: codexManifest.description,
      author: codexManifest.author,
      homepage: `${codexManifest.repository}#readme`,
      repository: codexManifest.repository,
      license: codexManifest.license,
    },
    'Claude plugin manifest must mirror the reviewed plugin identity and version.',
  );
  assert.ok(
    Array.isArray(keywords) && keywords.length && keywords.every((k) => typeof k === 'string'),
    'Claude plugin manifest must list string keywords.',
  );
}

/** The root identity and interface are allowlisted; MCP transports are validated separately. */
export function validateCliPluginManifest(manifest, { legacy = false } = {}) {
  assert.deepEqual(
    Object.keys(manifest).sort(),
    [
      '$schema',
      'name',
      'version',
      'description',
      'author',
      'repository',
      'license',
      'extensions',
    ].sort(),
    'CLI plugin manifest cannot declare connections or executable extensions.',
  );
  assert.deepEqual(Object.keys(manifest.extensions), ['com.openai']);
  const openai = manifest.extensions['com.openai'];
  const { requires_local_executor, ...metadata } = openai;
  if (Object.hasOwn(openai, 'requires_local_executor')) assert.equal(requires_local_executor, true);
  assert.deepEqual(
    Object.keys(metadata),
    ['interface'],
    'CLI plugin supports interface metadata only, without remote apps or hooks.',
  );
  assert.deepEqual(
    Object.keys(openai.interface).sort(),
    [
      'displayName',
      'shortDescription',
      'longDescription',
      'developerName',
      ...['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL'].filter(
        (field) => !legacy || Object.hasOwn(openai.interface, field),
      ),
      'category',
      'composerIcon',
      'composerIconDark',
      'logo',
      'logoDark',
      'defaultPrompt',
      'capabilities',
    ].sort(),
    'CLI plugin interface must match reviewed source guidance metadata.',
  );
}

export function validateCatalogTransport(portable, claude) {
  const url = 'https://mcp.anhedral.com/mcp';
  assert.deepEqual(portable, {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
    mcpServers: { 'anhedral-stack-catalog': { type: 'streamable-http', url } },
  });
  assert.deepEqual(claude, { mcpServers: { 'anhedral-stack-catalog': { type: 'http', url } } });
}
