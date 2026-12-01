import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, open, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { readBoundedFile } from '../bounded-file.js';
import { CliArgumentError } from '../cli-arguments.js';
import { CliFailure } from '../cli-errors.js';
import { trustedLinuxCredentialHelper } from './credential-helper.js';

export type PlatformFailureCategory = ConstructorParameters<typeof CliFailure>[3];
export const platformFailure = (
  message: string,
  nextAction = 'Run anhedral-platform login --help.',
  category: PlatformFailureCategory = 'context',
  retryable = false,
) => new CliFailure(message, 'PLATFORM_ACCESS_FAILED', nextAction, category, retryable);
export function platformOrigin(value = 'https://platform.anhedral.com') {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new CliArgumentError(
      'Choose a valid HTTPS API origin with --api-url.',
      'Run anhedral-platform login --help.',
    );
  }
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/' ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(url.hostname)))
  )
    throw new CliArgumentError(
      'Choose an HTTPS API origin (literal loopback is allowed for local testing).',
      'Run anhedral-platform login --help.',
    );
  return url.origin;
}
async function safeDirectory(path: string, privateMode = true): Promise<void> {
  const parent = dirname(path);
  if (parent !== path) {
    const info = await lstat(parent).catch(() => null);
    if (!info) await safeDirectory(parent, false);
    else if (info.isSymbolicLink() || !info.isDirectory())
      throw platformFailure('State directory is unsafe.');
  }
  await mkdir(path, { mode: 0o700 }).catch(async (error) => {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  });
  const info = await lstat(path);
  if (
    !info.isDirectory() ||
    info.isSymbolicLink() ||
    (privateMode &&
      process.platform !== 'win32' &&
      ((info.mode & 0o077) !== 0 || info.uid !== process.getuid?.()))
  )
    throw platformFailure('State directory must be owned by you with mode 0700.');
}
export async function readPrivate(path: string): Promise<unknown | null> {
  for (let p = dirname(path); ; p = dirname(p)) {
    const info = await lstat(p).catch(() => null);
    if (info?.isSymbolicLink() || (info && !info.isDirectory()))
      throw platformFailure('State directory is unsafe.');
    if (dirname(p) === p) break;
  }
  const info = await lstat(path).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!info) return null;
  if (
    !info.isFile() ||
    info.isSymbolicLink() ||
    info.size > 65536 ||
    (process.platform !== 'win32' && ((info.mode & 0o077) !== 0 || info.uid !== process.getuid?.()))
  )
    throw platformFailure('State file must be owned by you with mode 0600.');
  const text = readBoundedFile(path, 65536, (opened) => {
    if (
      opened.dev !== info.dev ||
      opened.ino !== info.ino ||
      (process.platform !== 'win32' &&
        ((opened.mode & 0o077) !== 0 || opened.uid !== process.getuid?.()))
    )
      throw platformFailure('State file changed or has unsafe permissions.');
  }).toString('utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw platformFailure(
      'Saved Platform state is not valid JSON. Preserve the file and reconcile the selected context.',
      'Run anhedral-platform whoami --context --help.',
    );
  }
}
export async function writePrivate(path: string, data: unknown) {
  await safeDirectory(dirname(path));
  await readPrivate(path);
  const temp = join(dirname(path), `.state-${randomUUID()}`);
  try {
    await writeFile(temp, JSON.stringify(data) + '\n', { mode: 0o600, flag: 'wx' });
    await rename(temp, path);
  } finally {
    await unlink(temp).catch(() => {});
  }
}
/** Serialize project selection and request journals; never steal a potentially live lock. */
export async function withProjectLock<T>(
  directory: string,
  operation: () => Promise<T>,
): Promise<T> {
  await safeDirectory(directory);
  const lockPath = join(directory, 'project-operation.lock');
  let file;
  try {
    file = await open(lockPath, 'wx', 0o600);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST')
      throw platformFailure(
        'Another project operation holds the workspace lock.',
        'Wait for the operation to finish. After an interrupted process, inspect .anhedral/platform/project-operation.lock and remove it only after confirming no project operation is running; preserve the saved operation state, then retry the same command without --new.',
        'conflict',
        true,
      );
    throw error;
  }
  try {
    await file.writeFile(
      JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }) + '\n',
    );
    return await operation();
  } finally {
    await file.close();
    await unlink(lockPath);
  }
}
export interface SecretStore {
  read(): Promise<unknown | null>;
  write(data: unknown): Promise<void>;
  clear(): Promise<void>;
}
export function runCredentialProcess(
  binary: string,
  args: string[],
  input = '',
  timeoutMs = 30000,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let result = '';
    let failure: Error | undefined;
    const timer = setTimeout(() => {
      failure = platformFailure(
        'System credential storage timed out. Check the credential service before retrying.',
      );
      child.kill('SIGKILL');
    }, timeoutMs);
    child.stdout.on('data', (data) => {
      result += data;
      if (result.length > 65536) {
        failure = platformFailure('System credential storage returned too much data.');
        child.kill('SIGKILL');
      }
    });
    child.on('error', () => {
      clearTimeout(timer);
      reject(
        platformFailure(
          'System credential storage is unavailable. Choose an explicit --credential-file if needed.',
        ),
      );
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (failure) reject(failure);
      else if (code === 0) resolve(result.trim());
      else reject(platformFailure('System credential storage could not be accessed.'));
    });
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}
export function secretStore(
  origin: string,
  file?: string,
  runProcess = runCredentialProcess,
  platform = process.platform,
  linuxHelper = trustedLinuxCredentialHelper,
): SecretStore {
  if (file && platform === 'win32')
    throw platformFailure(
      'Secure Windows credential storage is not implemented. Use macOS Keychain or Linux Secret Service for this preview.',
    );
  if (file)
    return {
      read: () => readPrivate(file),
      write: (data) => writePrivate(file, data),
      clear: async () => {
        await readPrivate(file);
        await unlink(file).catch((e) => {
          if (e.code !== 'ENOENT') throw e;
        });
      },
    };
  const account = createHash('sha256').update(origin).digest('hex');
  if (platform === 'darwin') {
    // -i reads commands on stdin, keeping secret values out of process argv.
    const run = (command: string) => runProcess('/usr/bin/security', ['-i'], command + '\n');
    const quote = (v: string) => '"' + v.replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"';
    return {
      read: async () => {
        try {
          return JSON.parse(
            await runProcess('/usr/bin/security', [
              'find-generic-password',
              '-s',
              'dev.anhedral.cli.v1',
              '-a',
              account,
              '-w',
            ]),
          );
        } catch {
          return null;
        }
      },
      write: async (data) => {
        await run(
          `add-generic-password -U -s dev.anhedral.cli.v1 -a ${account} -w ${quote(JSON.stringify(data))}`,
        );
        const stored = await runProcess('/usr/bin/security', [
          'find-generic-password',
          '-s',
          'dev.anhedral.cli.v1',
          '-a',
          account,
          '-w',
        ]);
        if (stored !== JSON.stringify(data))
          throw platformFailure('Credential storage could not be verified.');
      },
      clear: async () => {
        await runProcess('/usr/bin/security', [
          'delete-generic-password',
          '-s',
          'dev.anhedral.cli.v1',
          '-a',
          account,
        ]);
      },
    };
  }
  if (platform === 'linux')
    return {
      read: async () => {
        const value = await runProcess(await linuxHelper(), [
          'lookup',
          'service',
          'dev.anhedral.cli.v1',
          'origin',
          account,
        ]).catch(() => '');
        return value ? JSON.parse(value) : null;
      },
      write: async (data) => {
        await runProcess(
          await linuxHelper(),
          ['store', '--label=Anhedral CLI', 'service', 'dev.anhedral.cli.v1', 'origin', account],
          JSON.stringify(data),
        );
      },
      clear: async () => {
        await runProcess(await linuxHelper(), [
          'clear',
          'service',
          'dev.anhedral.cli.v1',
          'origin',
          account,
        ]);
      },
    };
  throw platformFailure('Secure credential storage is unsupported on this platform.');
}
