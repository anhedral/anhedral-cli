import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { selfHostedCompositionSchema } from '../composition/composition.js';
import type { CapabilityEditor } from '../composition/editor.js';
import { addCapabilityRecipe } from '../composition/recipes.js';
import {
  CAPABILITY_DEPENDENCIES,
  SELF_HOSTED_DEPENDENCIES,
  STACK_DEPENDENCIES,
} from '../dependencies.js';
import { GENERATOR_VERSION } from '../version.js';
import { appendGitignore } from '../util.js';
import { bootstrapWorkspace } from './bootstrap.js';
import { json, launchTemplate, stackTemplate } from './files.js';
import { scaffoldStyling } from './styling.js';
import { addTanstackAuth, scaffoldTanstack } from './tanstack.js';

const components = {
  web: ['apps/web/vite.config.ts', 'apps/web/package.json'],
  api: ['apps/api/src/server.ts', 'apps/api/package.json'],
  db: ['packages/db/src/schema.ts', 'packages/db/drizzle/0000_better_auth.sql'],
  auth: ['apps/api/src/auth.ts'],
  storage: ['apps/api/src/features/storage.ts'],
  hosting: ['compose.yaml', 'Dockerfile', 'Caddyfile', 'api-entrypoint.sh'],
};

export function selfHostedStatus(root: string) {
  const additions = Object.entries(components).map(([id, files]) => {
    const missingFiles = files.filter((file) => !existsSync(path.join(root, file)));
    return {
      id,
      missingFiles,
      sourceState: missingFiles.length ? 'incomplete' : 'installed',
    };
  });
  return {
    root,
    target: 'self-hosted',
    additions,
    sourceReady: additions.every((item) => item.sourceState === 'installed'),
    resourcesProvisionedByCli: false,
  };
}

export function scaffoldSelfHosted(e: CapabilityEditor, name: string) {
  e.set('anhedral.json', ['standard', 'hosting'], 'self-hosted');
  const installed = Object.keys(components);
  e.set('anhedral.json', ['capabilities', 'installed'], installed);
  e.set(
    'anhedral.json',
    ['composition'],
    selfHostedCompositionSchema.parse({
      contractVersion: 4,
      target: 'self-hosted',
      foundation: 'turborepo',
      generatorVersion: GENERATOR_VERSION,
      identity: 'better-auth-postgres-v1',
      capabilities: Object.fromEntries(installed.map((id) => [id, GENERATOR_VERSION])),
    }),
  );
  bootstrapWorkspace(e);
  scaffoldStyling(e);
  scaffoldTanstack(e, name, true);
  addTanstackAuth(e);
  e.merge('apps/web/package.json', 'dependencies', {
    'better-auth': CAPABILITY_DEPENDENCIES['better-auth'],
  });
  e.create('apps/web/src/routes/storage.tsx', launchTemplate('storage-page.tsx.txt'));
  json(e, 'apps/api/package.json', {
    name: '@workspace/api',
    private: true,
    type: 'module',
    scripts: { start: 'tsx src/server.ts', typecheck: 'tsc --noEmit' },
    dependencies: {
      hono: STACK_DEPENDENCIES.hono,
      '@hono/node-server': SELF_HOSTED_DEPENDENCIES['@hono/node-server'],
      tsx: STACK_DEPENDENCIES.tsx,
    },
    devDependencies: {
      typescript: STACK_DEPENDENCIES.typescript,
      '@types/node': STACK_DEPENDENCIES['@types/node'],
    },
  });
  json(e, 'apps/api/tsconfig.json', {
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'Bundler',
      strict: true,
      skipLibCheck: true,
      noEmit: true,
    },
    include: ['src'],
  });
  addCapabilityRecipe(e, 'db', name);
  addCapabilityRecipe(e, 'database-auth', name);
  e.create('apps/api/src/index.ts', stackTemplate('api-index.ts.txt'));
  e.create('apps/api/src/features/storage.ts', stackTemplate('storage.ts.txt'));
  e.create('apps/api/src/auth-platform.ts', 'export const platformAuthPlugins = () => [];\n');
  e.create(
    'apps/api/src/capabilities.ts',
    "import { authRoutes } from './features/auth';\nimport { storageRoutes } from './features/storage';\nexport const capabilities = authRoutes.route('/', storageRoutes);\n",
  );
  for (const [dest, asset] of Object.entries({
    'apps/api/src/environment.ts': 'environment.ts',
    'apps/api/src/server.ts': 'server.ts',
    'apps/web/vite.config.ts': 'vite.config.ts',
    'apps/web/src/lib/application.server.ts': 'application.server.ts',
    'compose.yaml': 'compose.yaml',
    Dockerfile: 'Dockerfile',
    'api-entrypoint.sh': 'api-entrypoint.sh',
    Caddyfile: 'Caddyfile',
    'README.md': 'README.md.txt',
    'data/README.md': 'data-readme.md.txt',
  }))
    e.create(dest, launchTemplate('self-hosted/' + asset));
  e.create(
    '.env.example',
    'POSTGRES_PASSWORD=\nBETTER_AUTH_SECRET=\nPUBLIC_APP_URL=http://localhost:8080\n',
  );
  e.create(
    '.dockerignore',
    'data/\n.git\n**/node_modules\n**/.output\n**/.turbo\n**/.env*\n**/.dev.vars*\n.anhedral*\n',
  );
  appendGitignore(e.root, ['/data/postgres/', '/data/seaweedfs/', '.output/', '.nitro/']);
  for (const dir of ['postgres', 'seaweedfs'])
    mkdirSync(path.join(e.root, 'data', dir), { recursive: true });
  e.set('turbo.json', ['tasks', 'build', 'outputs'], ['dist/**', '.output/**']);
  e.set('package.json', ['scripts', 'dev'], 'docker compose up --build');
  e.set(
    'package.json',
    ['scripts', 'db:migrate'],
    'docker compose run --rm api pnpm --dir packages/db exec drizzle-kit migrate',
  );
}
