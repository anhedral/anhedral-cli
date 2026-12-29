import { parseNpmPackJson } from './npm-pack.mjs';
import { verify } from './unified.mjs';
import { assertFrameworkReference } from '../plugin/plugin-package-policy.mjs';
import { releaseDirectory } from './release-directory.mjs';
import { packagePlugin } from '../plugin/package-plugin.mjs';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSyncPortable } from '../spawn-command.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../..');
const artifactDirectoryName = process.argv[2] ?? '.artifacts/release';
const artifactDirectory = releaseDirectory(repoRoot, artifactDirectoryName);
// Plugin finalization uses the immutable, already-published npm bytes.
// It must never pair current skills with a pack of the standalone generator.
const framework = JSON.parse(
  readFileSync(path.join(repoRoot, 'plugin/references/framework.json'), 'utf8'),
);
const manifest = JSON.parse(readFileSync(path.join(repoRoot, 'plugin/plugin.json'), 'utf8'));
assertFrameworkReference(framework, manifest.version);
const localArchive = process.env.ANHEDRAL_FRAMEWORK_ARCHIVE;
const spec = localArchive ? path.resolve(localArchive) : `anhedral@${framework.version}`;

if (artifactDirectory === repoRoot || !artifactDirectory.startsWith(`${repoRoot}${path.sep}`)) {
  throw new Error('Release artifact directory must be inside the repository root');
}

// The artifact hash cannot embed itself. Its external metadata binds the exact source.
const source = spawnSyncPortable('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' });
const sourceRevision = String(source.stdout ?? '').trim();
if (source.status !== 0 || !/^[a-f0-9]{40}$/.test(sourceRevision))
  throw new Error('Release artifact requires an exact Git source revision');
const npmCache = mkdtempSync(path.join(tmpdir(), 'anhedral-release-pack-'));

function digest(contents, algorithm, encoding) {
  return createHash(algorithm).update(contents).digest(encoding);
}

try {
  rmSync(artifactDirectory, { recursive: true, force: true });
  mkdirSync(artifactDirectory, { recursive: true });

  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSyncPortable(
    npmCommand,
    [
      'pack',
      '--json',
      '--ignore-scripts',
      '--registry=https://registry.npmjs.org/',
      '--pack-destination',
      artifactDirectory,
      ...(localArchive ? ['--offline'] : []),
      spec,
    ],
    {
      cwd: repoRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        npm_config_cache: npmCache,
      },
    },
  );

  if (result.status !== 0) {
    throw new Error(
      `npm pack failed\nstdout:\n${result.stdout ?? ''}\nstderr:\n${result.stderr ?? ''}`,
    );
  }

  const packed = parseNpmPackJson(String(result.stdout ?? ''));
  if (packed.length !== 1) {
    throw new Error(`Expected one packed artifact, received ${packed.length}`);
  }

  const packageResult = packed[0];
  if (
    packageResult.name !== framework.name ||
    packageResult.version !== framework.version ||
    packageResult.filename !== `anhedral-${framework.version}.tgz`
  )
    throw Error('Expected the exact framework package named by the plugin.');
  verify(artifactDirectory, framework.version, framework.integrity);

  const tarballPath = path.join(artifactDirectory, packageResult.filename);
  if (!existsSync(tarballPath)) {
    throw new Error(`npm pack reported a missing tarball: ${tarballPath}`);
  }

  const tarball = readFileSync(tarballPath);
  if (digest(tarball, 'sha256', 'hex') !== framework.sha256)
    throw Error('The framework archive SHA-256 does not match the reviewed package.');
  const integrity = `sha512-${digest(tarball, 'sha512', 'base64')}`;
  const shasum = digest(tarball, 'sha1', 'hex');

  if (integrity !== packageResult.integrity || shasum !== packageResult.shasum) {
    throw new Error('Packed tarball digest does not match npm pack metadata');
  }

  const metadata = {
    schemaVersion: 1,
    name: packageResult.name,
    version: packageResult.version,
    sourceRevision,
    filename: packageResult.filename,
    integrity,
    sha256: framework.sha256,
    shasum,
    size: statSync(tarballPath).size,
    unpackedSize: packageResult.unpackedSize,
    entryCount: packageResult.entryCount,
    files: packageResult.files.map((file) => file.path).sort(),
  };

  metadata.plugin = packagePlugin(repoRoot, artifactDirectory);

  const metadataPath = path.join(artifactDirectory, 'metadata.json');
  writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`);

  console.log(
    `Prepared ${path.relative(repoRoot, tarballPath)} (${metadata.integrity}, ${metadata.entryCount} files)`,
  );
  console.log(`Prepared ${metadata.plugin.filename} (${metadata.plugin.integrity})`);
} finally {
  rmSync(npmCache, { recursive: true, force: true });
}
