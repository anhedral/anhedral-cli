import { chmodSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { commandArgumentError, commandArguments } from './cli-arguments.js';
import { createReporter, type OutputOptions } from './cli-output.js';
import { CapabilityEditor } from './composition/editor.js';
import { PostCommitError, runStagedTransaction } from './transactions/transaction.js';
import { createUiFile, setupExpoUi, setupReactUi, type UiApp, uiDependencies } from './ui-setup.js';
import { execFile, writeFile } from './util.js';

const registry = 'https://anhedral.com/r/anhedral-ui/v0.1.0/';
const metadataTarget = /^components\/anhedral-ui\/(?:internal\/)?[a-z0-9-]+\.(?:ts|tsx|css)$/;
const packageSpec = /^((?:@[a-z0-9-]+\/)?[a-z0-9.-]+)@(\~?\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?)$/;
const registryItem = z.object({
  name: z.string(),
  dependencies: z.array(z.string().regex(packageSpec)).default([]),
  files: z
    .array(z.object({ target: z.string().regex(metadataTarget), content: z.string() }))
    .min(1),
});

function appAt(e: CapabilityEditor, root: string): UiApp | undefined {
  const file = path.posix.join(root, 'package.json');
  if (e.read(file) === null) return;
  const manifest = e.json(file);
  const dependencies = { ...manifest.devDependencies, ...manifest.dependencies };
  if (typeof dependencies.expo === 'string') return { root, platform: 'react-native' };
  if (typeof dependencies.react === 'string' && typeof dependencies['react-dom'] === 'string')
    return { root, platform: 'react' };
}

function findApps(e: CapabilityEditor): UiApp[] {
  const local = appAt(e, '');
  return local
    ? [local]
    : ['apps/web', 'apps/mobile'].flatMap((dir) => {
        const app = appAt(e, dir);
        return app ? [app] : [];
      });
}

async function loadItem(name: string, request: typeof fetch) {
  const url = new URL(name + '.json', registry);
  const response = await request(url, { redirect: 'error', signal: AbortSignal.timeout(15_000) });
  if (!response.ok || !response.body)
    throw Error(`Could not load native UI item "${name}" (${response.status}).`);
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2 * 1024 * 1024) throw Error(`Native UI item "${name}" exceeds its size limit.`);
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
  }
  const item = registryItem.parse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  if (item.name !== name) throw Error(`Registry response does not match UI item "${name}".`);
  return item;
}

export async function runUiInstall(
  args: readonly string[],
  output: OutputOptions,
  run = execFile,
  request = fetch,
): Promise<void> {
  const parsed = commandArguments('add', args);
  const component = parsed.positional[1];
  if (component && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(component))
    throw commandArgumentError('add ui', 'Use a component name such as button or accordion.');

  const root = realpathSync(process.cwd());
  const editor = new CapabilityEditor(root, {});
  const apps = findApps(editor);
  const native = apps.find(({ platform }) => platform === 'react-native');
  const web = apps.find(({ platform }) => platform === 'react');
  const webSupportsComponent = !component || component === 'theme' || component === 'button';
  const registryUrl = component ? new URL(component + '.json', registry).href : undefined;
  const dryRun = parsed.has('--dry-run');
  const reporter = createReporter(output, () =>
    dryRun
      ? JSON.stringify({ component, apps, registryUrl }, null, 2)
      : `Anhedral UI ready in ${apps.map(({ platform, root: app }) => `${app || '.'} (${platform})`).join(', ')}.` +
        (web && !webSupportsComponent
          ? ` "${component}" was installed for React Native only.`
          : ''),
  );

  if (dryRun && !apps.length && component) {
    reporter.result({ component, registryUrl, dryRun });
    return;
  }
  if (!apps.length)
    throw commandArgumentError(
      'add ui',
      'No React web app or Expo app found here or in apps/web and apps/mobile.',
    );
  if (!native && !webSupportsComponent)
    throw commandArgumentError(
      'add ui',
      `"${component}" has no React preset. Web currently supports button.`,
    );
  if (dryRun) {
    reporter.result({ component, apps, registryUrl: native ? registryUrl : undefined, dryRun });
    return;
  }

  const directories: string[] = [];
  if (web) directories.push(setupReactUi(editor, web, component));
  if (native) {
    const [theme, item] = await Promise.all([
      loadItem('theme', request),
      component && component !== 'theme' ? loadItem(component, request) : undefined,
    ]);
    const themeSource = theme.files.find(
      ({ target }) => target === 'components/anhedral-ui/theme.css',
    );
    if (!themeSource) throw Error('The native UI theme is missing theme.css.');
    const directory = setupExpoUi(editor, native, themeSource.content);
    directories.push(directory);
    const dependencies = Object.fromEntries(
      [...theme.dependencies, ...(item?.dependencies ?? [])].map((specifier) => {
        const [, name, version] = packageSpec.exec(specifier)!;
        return [name, version];
      }),
    );
    uiDependencies(editor, native, dependencies);
    for (const file of item?.files ?? []) {
      const relative = file.target.slice('components/anhedral-ui/'.length);
      createUiFile(editor, path.posix.join(directory, relative), file.content);
    }
  }

  const files = [...editor.writes.keys()];
  const install = () => {
    if (!parsed.has('--skip-install')) run('pnpm', ['install', '--no-frozen-lockfile'], root);
  };
  if (files.length) {
    await runStagedTransaction(root, {
      commitPaths: files,
      prepare: () => editor.verify(),
      build: async (stage) => {
        for (const [file, content] of editor.writes) {
          const destination = path.join(stage, file);
          writeFile(destination, content);
          if (editor.before.get(file) !== null)
            chmodSync(destination, statSync(path.join(root, file)).mode & 0o777);
        }
        editor.verify();
      },
      afterCommit: install,
    });
  } else {
    try {
      install();
    } catch (error) {
      throw new PostCommitError([], error);
    }
  }
  reporter.result({ component, apps, directories, files, dryRun });
}
