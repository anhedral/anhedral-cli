import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { validateCommand } from '../dist/cli-arguments.js';
import { runUiInstall } from '../dist/ui-install.js';

const bin = fileURLToPath(new URL('../dist/bin.js', import.meta.url));
const url = 'https://anhedral.com/r/anhedral-ui/v0.1.0/';

function write(root, filename, value) {
  const destination = path.join(root, filename);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, value);
}

function webApp(root) {
  write(
    root,
    'package.json',
    '{"type":"module","dependencies":{"react":"19.2.0","react-dom":"19.2.0"}}',
  );
  write(root, 'src/main.tsx', 'export default function App() { return <main />; }\n');
}

function expoApp(root) {
  write(root, 'package.json', '{"dependencies":{"expo":"58.0.26","react":"19.2.0"}}');
  write(root, 'App.tsx', 'export default function App() { return null; }\n');
}

async function registry(input) {
  const name = new URL(input).pathname.split('/').at(-1).replace('.json', '');
  return Response.json({
    name,
    dependencies: ['uniwind@1.14.0', 'tailwindcss@4.3.5'],
    files: [
      name === 'theme'
        ? {
            target: 'components/anhedral-ui/theme.css',
            content: '@import "tailwindcss";\n@import "uniwind";\n',
          }
        : { target: 'components/anhedral-ui/button.ts', content: 'export const Button = true;\n' },
    ],
  });
}

test('add ui has optional component syntax and an offline dry run', () => {
  assert.doesNotThrow(() => validateCommand('add', ['ui']));
  assert.doesNotThrow(() => validateCommand('add', ['ui', 'button', '--skip-install']));
  assert.throws(() => validateCommand('add', ['ui', 'button', 'toggle']), /Expected component/);
  const scratch = mkdtempSync(path.join(tmpdir(), 'anhedral-ui-dry-'));
  try {
    const output = execFileSync(
      process.execPath,
      [bin, 'add', 'ui', 'button', '--dry-run', '--json'],
      { cwd: scratch },
    );
    assert.deepEqual(JSON.parse(output), {
      component: 'button',
      registryUrl: url + 'button.json',
      dryRun: true,
    });
    assert.match(
      execFileSync(process.execPath, [bin, 'add', 'ui', '--help']).toString(),
      /add ui \[component\]/,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

for (const layout of ['web only', 'Expo only', 'both clients']) {
  test(`setup and Button support ${layout} without creating another app`, async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'anhedral-ui-install-'));
    const previous = process.cwd();
    const web = layout === 'both clients' ? path.join(root, 'apps/web') : root;
    const native = layout === 'both clients' ? path.join(root, 'apps/mobile') : root;
    const hasWeb = layout !== 'Expo only';
    const hasNative = layout !== 'web only';
    const calls = [];
    const requests = [];
    const run = (...args) => calls.push(args);
    const request = async (item) => {
      requests.push(String(item));
      return registry(item);
    };
    try {
      if (layout === 'both clients') write(root, 'package.json', '{"private":true}');
      if (hasWeb) webApp(web);
      if (hasNative) expoApp(native);
      process.chdir(root);
      await runUiInstall(['ui', '--dry-run'], { quiet: true }, run, request);
      assert.equal(requests.length, 0);
      assert.equal(calls.length, 0);
      await runUiInstall(['ui'], { quiet: true }, run, request);
      assert.deepEqual(calls, [['pnpm', ['install', '--no-frozen-lockfile'], process.cwd()]]);
      const webButton = path.join(web, 'src/components/ui/react/button.tsx');
      const nativeButton = path.join(native, 'components/ui/react-native/button.ts');
      assert.equal(existsSync(webButton), false);
      assert.equal(existsSync(nativeButton), false);
      await runUiInstall(['ui', 'button', '--skip-install'], { quiet: true }, run, request);
      if (hasWeb) {
        const manifest = JSON.parse(readFileSync(path.join(web, 'package.json')));
        assert.equal(manifest.dependencies['@ui-sdk/react'], '0.1.0-beta.23');
        assert.match(readFileSync(webButton, 'utf8'), /@ui-sdk\/react\/button/);
        assert.match(
          readFileSync(path.join(web, 'src/main.tsx'), 'utf8'),
          /components\/ui\/react\/theme.css/,
        );
      } else {
        assert.equal(existsSync(webButton), false);
        assert.equal(existsSync(path.join(root, 'apps/web')), false);
      }
      if (hasNative) {
        assert.match(
          readFileSync(path.join(native, 'metro.config.js'), 'utf8'),
          /withUniwindConfig/,
        );
        assert.match(readFileSync(path.join(native, 'App.tsx'), 'utf8'), /anhedral-ui.css/);
        assert.match(
          readFileSync(path.join(native, 'anhedral-ui.css'), 'utf8'),
          /components\/ui\/react-native\/theme.css/,
        );
        assert.equal(readFileSync(nativeButton, 'utf8'), 'export const Button = true;\n');
      } else {
        assert.equal(requests.length, 0);
        assert.equal(existsSync(nativeButton), false);
        assert.equal(existsSync(path.join(root, 'apps/mobile')), false);
      }
      const edited = hasNative ? nativeButton : webButton;
      writeFileSync(edited, '// custom button\n');
      const config = hasNative
        ? path.join(native, 'metro.config.js')
        : path.join(web, 'postcss.config.mjs');
      const before = readFileSync(config, 'utf8');
      // Running from a client directory targets that client even in the combined workspace.
      process.chdir(hasNative ? native : web);
      await runUiInstall(['ui', 'button', '--skip-install'], { quiet: true }, run, request);
      assert.equal(readFileSync(edited, 'utf8'), '// custom button\n');
      assert.equal(readFileSync(config, 'utf8'), before);
      assert.equal(calls.length, 1);
    } finally {
      process.chdir(previous);
      rmSync(root, { recursive: true, force: true });
    }
  });
}

test('a malformed native registry item leaves both apps untouched', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'anhedral-ui-registry-'));
  const previous = process.cwd();
  try {
    webApp(path.join(root, 'apps/web'));
    expoApp(path.join(root, 'apps/mobile'));
    process.chdir(root);
    await assert.rejects(() =>
      runUiInstall(['ui', 'button', '--skip-install'], { quiet: true }, undefined, (item) =>
        String(item).endsWith('/theme.json')
          ? registry(item)
          : Promise.resolve(
              Response.json({
                name: 'button',
                files: [
                  { target: 'components/anhedral-ui/../../App.tsx', content: 'invalid target' },
                ],
              }),
            ),
      ),
    );
    assert.equal(existsSync(path.join(root, 'apps/web/postcss.config.mjs')), false);
    assert.equal(existsSync(path.join(root, 'apps/mobile/metro.config.js')), false);
  } finally {
    process.chdir(previous);
    rmSync(root, { recursive: true, force: true });
  }
});
