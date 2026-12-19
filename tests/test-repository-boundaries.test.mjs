import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertPublishedModules,
  checkRepositoryBoundary,
  policy,
  sourceViolations,
} from '../scripts/checks/repository-boundaries.mjs';

test('public repository contains only reviewed scaffolding modules', () => {
  assert.equal(checkRepositoryBoundary(), policy.modules.length);
});
test('private imports cannot bypass boundaries through types, re-exports or computed loads', () => {
  for (const source of [
    'import type { X } from "@anhedral/db";',
    'export * from "@anhedral/business-model";',
    'const x = import("../../anhedral-main/apps/api/src/app.ts");',
    'const x = require("@anhedral/platform-contracts");',
    'type T = import("@anhedral/db/schema").T;',
    'import x = require("@anhedral/db");',
    'const x = import(target);',
    'const x = require(`@anhedral/db`);',
  ])
    assert.ok(sourceViolations('src/standard.ts', source).length, source);
  assert.deepEqual(
    sourceViolations('src/standard.ts', 'import { x } from "./composition/composition.js";'),
    [],
  );
});
test('packed modules reject additions, missing declarations and private implementation', () => {
  const files = policy.modules.flatMap((name) => [`dist/${name}.js`, `dist/${name}.d.ts`]);
  assertPublishedModules(files);
  for (const changed of [
    [...files, 'dist/private-hosting.js'],
    files.slice(1),
    [...files, 'dist/source.js.map'],
  ])
    assert.throws(() => assertPublishedModules(changed));
});
