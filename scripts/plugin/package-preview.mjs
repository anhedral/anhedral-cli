import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildPluginArchive, storedArchive } from './package-plugin.mjs';
import { readStoredArchive } from './publish-plugin-source.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { contents } = buildPluginArchive(root);
const name = 'anhedral-preview';
const directory = 'anhedral-plugin-preview';
const files = readStoredArchive(contents).map((file) => ({
  name: `${directory}/plugin/${file.name}`,
  contents: file.contents,
}));

for (const [catalog, manifest] of [
  [
    '.agents/plugins/marketplace.json',
    {
      name,
      plugins: [
        {
          name: 'anhedral',
          source: { source: 'local', path: './plugin' },
          policy: { installation: 'AVAILABLE' },
        },
      ],
    },
  ],
  [
    '.claude-plugin/marketplace.json',
    {
      name,
      owner: { name: 'Anhedral' },
      description: 'Local preview of the Anhedral CLI and deployment skills.',
      plugins: [
        { name: 'anhedral', source: './plugin', description: 'Anhedral CLI and deployment skills' },
      ],
    },
  ],
]) {
  files.push({
    name: `${directory}/${catalog}`,
    contents: Buffer.from(JSON.stringify(manifest, null, 2) + '\n'),
  });
}

const output = path.join(root, '.artifacts', `${directory}.zip`);
mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, storedArchive(files));
console.log(output);
