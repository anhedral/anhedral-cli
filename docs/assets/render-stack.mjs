import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.length !== 3 || process.argv[2] !== '--png')
  throw Error('Usage: node docs/assets/render-stack.mjs --png');

const require = createRequire(
  process.env.DOCS_NODE_MODULES
    ? path.join(process.env.DOCS_NODE_MODULES, '_docs.cjs')
    : import.meta.url,
);
const sharp = require('sharp');
const source = fileURLToPath(new URL('anhedral-stack.svg', import.meta.url));
const output = fileURLToPath(new URL('anhedral-stack.png', import.meta.url));
await sharp(source, { density: 144 }).png().toFile(output);
