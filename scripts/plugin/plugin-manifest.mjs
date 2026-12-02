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
  const { requires_local_executor, review, ...metadata } = openai;
  if (Object.hasOwn(openai, 'requires_local_executor')) assert.equal(requires_local_executor, true);
  if (Object.hasOwn(openai, 'review')) {
    assert.deepEqual(Object.keys(review), ['test_cases']);
    const cases = review.test_cases;
    assert.deepEqual(Object.keys(cases).sort(), ['negative', 'positive']);
    for (const [kind, count] of [
      ['positive', 5],
      ['negative', 3],
    ]) {
      assert.ok(Array.isArray(cases[kind]) && cases[kind].length === count);
      const fields =
        kind === 'positive'
          ? ['description', 'expected_behavior', 'prompt', 'tools_triggered']
          : ['description', 'prompt'];
      for (const item of cases[kind]) {
        assert.deepEqual(Object.keys(item).sort(), fields);
        assert.ok(fields.every((key) => typeof item[key] === 'string' && item[key].trim()));
        if (kind === 'positive')
          assert.ok(['get_stack_release', 'get_stack_capability'].includes(item.tools_triggered));
      }
    }
  }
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
