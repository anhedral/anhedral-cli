import { posix as path } from 'node:path';
import ts from 'typescript';
import type { CapabilityEditor } from './composition/editor.js';
import { commandArgumentError } from './cli-arguments.js';

const tailwind = '4.3.5';
const uiSdk = '0.1.0-beta.23';
const webTheme = `@theme {
  --color-anhedral-action: #242424;
  --color-anhedral-action-text: #fff;
  --color-anhedral-action-hover: #444;
}
`;
const webButton = `'use client';

import type { ComponentProps } from 'react';
import { Button as Primitive } from '@ui-sdk/react/button';

export function Button({ className, ...props }: ComponentProps<typeof Primitive>) {
  return (
    <Primitive
      className={[
        'inline-flex min-h-9 items-center justify-center rounded-md px-4 text-sm font-medium',
        'bg-anhedral-action text-anhedral-action-text hover:bg-anhedral-action-hover',
        'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50',
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    />
  );
}
`;

export type UiApp = { root: string; platform: 'react' | 'react-native' };

function relativeImport(from: string, to: string) {
  const relative = path.relative(path.dirname(from), to);
  return relative.startsWith('.') ? relative : './' + relative;
}

function sourceFile(filename: string, code: string) {
  return ts.createSourceFile(filename, code, ts.ScriptTarget.Latest, true);
}

function importedPaths(file: ts.SourceFile) {
  return file.statements.flatMap((statement) =>
    ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)
      ? [statement.moduleSpecifier.text]
      : [],
  );
}

function addImport(e: CapabilityEditor, entry: string, stylesheet: string) {
  const text = e.read(entry)!;
  const file = sourceFile(entry, text);
  if (
    importedPaths(file).some(
      (specifier) =>
        specifier.startsWith('.') &&
        path.normalize(path.join(path.dirname(entry), specifier)) === stylesheet,
    )
  )
    return;
  let offset = /^#![^\r\n]*\r?\n/.exec(text)?.[0].length ?? 0;
  for (const statement of file.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
    offset = statement.end;
  }
  const statement = `import ${JSON.stringify(relativeImport(entry, stylesheet))};`;
  e.writes.set(
    entry,
    offset
      ? text.slice(0, offset) + '\n' + statement + '\n' + text.slice(offset)
      : statement + '\n' + text,
  );
}

function addCssImport(e: CapabilityEditor, stylesheet: string, imported: string) {
  const source = e.read(stylesheet)!;
  const specifier = relativeImport(stylesheet, imported);
  if (source.includes(`"${specifier}"`) || source.includes(`'${specifier}'`)) return;
  const charset = /^\s*@charset\s+["'][^"']+["'];\s*/.exec(source)?.[0] ?? '';
  e.writes.set(
    stylesheet,
    charset + `@import ${JSON.stringify(specifier)};\n` + source.slice(charset.length),
  );
}

function firstFile(e: CapabilityEditor, root: string, names: readonly string[]) {
  return names.map((name) => path.join(root, name)).find((file) => e.read(file) !== null);
}

function requireEntry(e: CapabilityEditor, app: UiApp, names: readonly string[]) {
  const entry = firstFile(e, app.root, names);
  if (!entry)
    throw commandArgumentError(
      'add ui',
      `No supported ${app.platform} app entry in ${app.root || '.'}. Expected ${names.join(', ')}.`,
    );
  return entry;
}

export function createUiFile(e: CapabilityEditor, file: string, source: string) {
  if (e.read(file) === null) e.create(file, source);
}

export function uiDependencies(
  e: CapabilityEditor,
  app: UiApp,
  dependencies: Record<string, string>,
) {
  const file = path.join(app.root, 'package.json');
  const manifest = e.json(file);
  for (const [name, version] of Object.entries(dependencies)) {
    if (
      manifest.dependencies?.[name] === undefined &&
      manifest.devDependencies?.[name] === undefined
    )
      e.set(file, ['dependencies', name], version);
  }
}

function checkTailwind(e: CapabilityEditor, app: UiApp) {
  const manifest = e.json(path.join(app.root, 'package.json'));
  const version = manifest.dependencies?.tailwindcss ?? manifest.devDependencies?.tailwindcss;
  if (typeof version === 'string' && /^[~^]?([0-3])\./.test(version))
    throw commandArgumentError(
      'add ui',
      `Upgrade Tailwind CSS to v4 in ${app.root || '.'} before setting up UI.`,
    );
}

function configurePostcss(e: CapabilityEditor, app: UiApp) {
  const vite = firstFile(e, app.root, [
    'vite.config.ts',
    'vite.config.js',
    'vite.config.mts',
    'vite.config.mjs',
    'vite.config.cjs',
    'vite.config.cts',
  ]);
  if (vite && e.read(vite)!.includes('@tailwindcss/vite')) return;
  uiDependencies(e, app, { '@tailwindcss/postcss': tailwind });
  const manifestPath = path.join(app.root, 'package.json');
  const manifest = e.json(manifestPath);
  if (manifest.postcss) {
    const plugins = manifest.postcss.plugins;
    if (plugins && Array.isArray(plugins)) {
      if (!plugins.includes('@tailwindcss/postcss'))
        e.set(manifestPath, ['postcss', 'plugins'], [...plugins, '@tailwindcss/postcss']);
    } else if (!plugins || typeof plugins === 'object') {
      if (!plugins?.['@tailwindcss/postcss'])
        e.set(manifestPath, ['postcss', 'plugins', '@tailwindcss/postcss'], {});
    } else {
      throw commandArgumentError(
        'add ui',
        'Add @tailwindcss/postcss to the existing PostCSS configuration first.',
      );
    }
    return;
  }
  const config = firstFile(e, app.root, [
    'postcss.config.mjs',
    'postcss.config.js',
    'postcss.config.cjs',
    'postcss.config.ts',
    '.postcssrc',
    '.postcssrc.json',
    '.postcssrc.js',
    '.postcssrc.cjs',
    '.postcssrc.mjs',
    '.postcssrc.yaml',
    '.postcssrc.yml',
  ]);
  if (!config) {
    e.create(
      path.join(app.root, 'postcss.config.mjs'),
      'export default { plugins: { "@tailwindcss/postcss": {} } };\n',
    );
    return;
  }

  const text = e.read(config)!;
  if (text.includes('@tailwindcss/postcss')) return;
  const file = sourceFile(config, text);
  const plugin = '"@tailwindcss/postcss"';
  for (const statement of file.statements) {
    const expression = ts.isExportAssignment(statement)
      ? statement.expression
      : ts.isExpressionStatement(statement) &&
          ts.isBinaryExpression(statement.expression) &&
          statement.expression.left.getText(file) === 'module.exports'
        ? statement.expression.right
        : undefined;
    if (!expression || !ts.isObjectLiteralExpression(expression)) continue;
    const plugins = expression.properties.find(
      (property) =>
        ts.isPropertyAssignment(property) &&
        property.name.getText(file).replace(/^['"]|['"]$/g, '') === 'plugins',
    );
    if (!plugins || !ts.isPropertyAssignment(plugins)) continue;
    const value = plugins.initializer;
    if (ts.isObjectLiteralExpression(value) || ts.isArrayLiteralExpression(value)) {
      const position = value.getStart(file) + 1;
      const addition = ts.isObjectLiteralExpression(value) ? plugin + ': {}, ' : plugin + ', ';
      e.writes.set(config, text.slice(0, position) + addition + text.slice(position));
      return;
    }
  }
  throw commandArgumentError(
    'add ui',
    `Add @tailwindcss/postcss to ${config} first. The existing configuration is preserved.`,
  );
}

export function setupReactUi(e: CapabilityEditor, app: UiApp, component?: string) {
  checkTailwind(e, app);
  const entry = requireEntry(e, app, [
    'src/routes/__root.tsx',
    'src/main.tsx',
    'src/main.jsx',
    'src/main.ts',
    'src/main.js',
    'app/layout.tsx',
    'src/app/layout.tsx',
    'main.tsx',
    'main.jsx',
  ]);
  const inSrc = path.relative(app.root, entry).startsWith('src/');
  const directory = path.join(app.root, inSrc ? 'src' : '', 'components/ui/react');
  const stylesheet = path.join(directory, 'theme.css');
  const imports = importedPaths(sourceFile(entry, e.read(entry)!));
  const existingCss = imports
    .filter((name) => /^\.\.?\//.test(name) && /\.css(?:\?url)?$/.test(name))
    .map((name) => path.normalize(path.join(path.dirname(entry), name.replace(/\?url$/, ''))))
    .find((name) => name !== stylesheet && e.read(name)?.includes('@import'));
  const usesTailwind =
    existingCss && /@import\s+['"]tailwindcss(?:\/index\.css)?['"]/.test(e.read(existingCss)!);
  createUiFile(e, stylesheet, (usesTailwind ? '' : '@import "tailwindcss";\n\n') + webTheme);
  if (existingCss) addCssImport(e, existingCss, stylesheet);
  else addImport(e, entry, stylesheet);
  uiDependencies(e, app, { '@ui-sdk/react': uiSdk, '@ui-sdk/core': uiSdk, tailwindcss: tailwind });
  configurePostcss(e, app);
  if (component === 'button') createUiFile(e, path.join(directory, 'button.tsx'), webButton);
  return directory;
}

export function setupExpoUi(e: CapabilityEditor, app: UiApp, theme: string) {
  checkTailwind(e, app);
  const entry = requireEntry(e, app, [
    'src/app/_layout.tsx',
    'app/_layout.tsx',
    'app/_layout.jsx',
    'src/App.tsx',
    'App.tsx',
    'App.jsx',
    'App.js',
  ]);
  const directory = path.join(app.root, 'components/ui/react-native');
  const stylesheet = path.join(directory, 'theme.css');
  createUiFile(
    e,
    stylesheet,
    '@source ".";\n\n' + theme.replace(/^@import\s+["'](?:tailwindcss|uniwind)["'];\s*/gm, ''),
  );
  const manifest = e.json(path.join(app.root, 'package.json'));
  const metro = firstFile(e, app.root, [
    'metro.config.js',
    'metro.config.cjs',
    'metro.config.mjs',
    'metro.config.ts',
    'metro.config.json',
  ]);
  const existing = metro ? e.read(metro)! : '';
  let globalCss: string;
  if (existing.includes('uniwind/metro')) {
    const configured = /\bcssEntryFile\s*:\s*(['"])([^'"\r\n]+)\1/.exec(existing)?.[2];
    if (!configured || path.isAbsolute(configured) || configured.split('/').includes('..'))
      throw commandArgumentError(
        'add ui',
        `Set a project-relative cssEntryFile in ${metro} before adding UI.`,
      );
    globalCss = path.join(app.root, configured);
    if (e.read(globalCss) === null)
      throw commandArgumentError(
        'add ui',
        `The configured Uniwind stylesheet is missing: ${globalCss}.`,
      );
  } else {
    globalCss = path.join(app.root, 'anhedral-ui.css');
    const defaults = '@import "tailwindcss";\n@import "uniwind";\n';
    createUiFile(e, globalCss, defaults);
    const wrap =
      'require("uniwind/metro").withUniwindConfig(module.exports, { cssEntryFile: "./anhedral-ui.css" })';
    if (metro) {
      if (!/\.(?:cjs|js)$/.test(metro) || !/module\.exports\s*=/.test(existing))
        throw commandArgumentError(
          'add ui',
          `Wrap the existing export in ${metro} with Uniwind before adding UI.`,
        );
      e.writes.set(metro, existing.trimEnd() + `\n\nmodule.exports = ${wrap};\n`);
    } else {
      const config = path.join(
        app.root,
        manifest.type === 'module' ? 'metro.config.cjs' : 'metro.config.js',
      );
      e.create(
        config,
        'module.exports = require("expo/metro-config").getDefaultConfig(__dirname);\n' +
          `module.exports = ${wrap};\n`,
      );
    }
  }
  if (globalCss !== stylesheet) addCssImport(e, globalCss, stylesheet);
  addImport(e, entry, globalCss);
  return directory;
}
