import { checkRepositoryBoundary } from '../checks/repository-boundaries.mjs';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ANHEDRAL_STACK } from '../../dist/composition/catalog.js';
import { GENERATOR_VERSION } from '../../dist/version.js';

checkRepositoryBoundary();
const entry = fileURLToPath(new URL('../../dist/bin.js', import.meta.url));
if (!readFileSync(entry, 'utf8').startsWith('#!/usr/bin/env node\n')) {
  throw new Error('Compiled CLI must preserve its Node.js shebang');
}
chmodSync(entry, 0o755);
// Build the historical Stack CLI without changing the unified framework plugin.
const references = new URL('../../assets/stack-guides/', import.meta.url);
mkdirSync(references, { recursive: true });
writeFileSync(
  new URL('stack-registry.json', references),
  JSON.stringify({ ...ANHEDRAL_STACK, cliVersion: GENERATOR_VERSION }, null, 2) + '\n',
);
// Preserve existing npm documentation paths from their canonical guides.
const docs = new URL('../../docs/', import.meta.url);
mkdirSync(docs, { recursive: true });
for (const [source, destination] of [
  ['stack-architecture.md', 'stack-standard.md'],
  ['stack-additions.md', 'capabilities.md'],
  ['web-ui.md', 'ui.md'],
]) {
  const contents = readFileSync(new URL(source, references), 'utf8')
    .replaceAll('](stack-additions.md)', '](capabilities.md)')
    .replaceAll('](web-ui.md)', '](ui.md)')
    .replace(
      'https://github.com/anhedral/anhedral-cli/blob/main/docs/assets/anhedral-stack.svg',
      'assets/anhedral-stack.svg',
    );
  writeFileSync(new URL(destination, docs), contents);
}
const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
const workflow = readme.indexOf('## Anhedral CLI workflow\n');
const evidence = readme.indexOf('## Development evidence\n', workflow);
if (workflow < 0 || evidence < 0) throw new Error('Missing packaged README sections');
writeFileSync(
  new URL('software-factory.md', docs),
  readme.slice(workflow, evidence).trimEnd() + '\n',
);
writeFileSync(new URL('verification.md', docs), readme.slice(evidence));
