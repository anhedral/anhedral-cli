import { assertFrameworkReference } from './plugin-package-policy.mjs';
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildPluginArchive } from './package-plugin.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
if (existsSync(new URL('../../plugin/runtime', import.meta.url)))
  throw Error('Plugin must not ship an executable managed runtime.');
const manifest = JSON.parse(readFileSync(new URL('../../plugin/plugin.json', import.meta.url)));
const release = JSON.parse(
  readFileSync(new URL('../../plugin/references/framework.json', import.meta.url)),
);
assertFrameworkReference(release, manifest.version);
if (
  !readFileSync(new URL('../../LICENSE', import.meta.url)).equals(
    readFileSync(new URL('../../plugin/LICENSE', import.meta.url)),
  )
)
  throw Error('Plugin license differs from the project license.');
buildPluginArchive(root);
// Claude Code's own validator is authoritative for its manifests and skill frontmatter.
// It is optional locally; an unavailable CLI is reported, never treated as a pass.
for (const target of ['plugin', '.']) {
  const result = spawnSync(
    process.env.ANHEDRAL_CLAUDE_BIN || 'claude',
    ['plugin', 'validate', '--strict', target],
    {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  if (result.error?.code === 'ENOENT') {
    console.warn('Claude Code CLI not found: strict Claude plugin validation was skipped.');
    break;
  }
  if (result.status !== 0)
    throw Error(
      `claude plugin validate --strict ${target} failed:\n${result.stdout}${result.stderr}`,
    );
}
console.log('Framework guidance plugin validated for Codex and Claude Code.');
