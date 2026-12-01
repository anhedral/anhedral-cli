import { argv } from 'node:process';
import { completionScript } from './completion.js';
import { createReporter, type OutputOptions } from './cli-output.js';
import { rootUsage, commandHelp } from './registry/usage.js';
import { GENERATOR_VERSION } from './version.js';
import { describeFailure } from './cli-errors.js';
import {
  commandDefinition,
  executableFor,
  GLOBAL_OPTIONS,
  type Executable,
} from './command-schema.js';
import {
  commandArguments,
  CliArgumentError,
  globalArguments,
  inlineArguments,
  validateCommand,
} from './cli-arguments.js';

export async function runCli(
  executable: Executable,
  runCommand: (command: string, args: string[], output: OutputOptions) => Promise<void>,
): Promise<void> {
  const input = argv.slice(2);
  let [command, ...args] = input;
  const separator = input.indexOf('--');
  let json = input.slice(0, separator < 0 ? undefined : separator).includes('--json');

  function beforeSeparator(values: readonly string[]): readonly string[] {
    const end = values.indexOf('--');
    return values.slice(0, end < 0 ? undefined : end);
  }
  function helpRequested(): boolean {
    return (
      [undefined, '--help', '-h', 'help'].includes(command) ||
      beforeSeparator(args).some((arg) => arg === '--help' || arg === '-h')
    );
  }
  function printHelp(): void {
    let topics: string[] = [];
    if (command === 'help') {
      topics = beforeSeparator(args).filter((arg) => !['--json', '--help', '-h'].includes(arg));
    } else if (command && !['--help', '-h'].includes(command)) {
      topics = [command];
      let definition = commandDefinition(command);
      const options = [...(definition?.options ?? []), ...GLOBAL_OPTIONS];
      const values = beforeSeparator(args);
      let leafArguments = 0;
      for (let index = 0; index < values.length; index++) {
        const value = values[index];
        if (value.startsWith('-')) {
          const option = options.find(
            (item) => item.flag === value || item.aliases?.includes(value),
          );
          if (option?.arity && values[index + 1] && !values[index + 1].startsWith('-')) index++;
          continue;
        }
        if (
          !definition?.children ||
          (command === 'init' && !Object.hasOwn(definition.children, value))
        ) {
          leafArguments++;
          if (leafArguments > (definition?.positional?.max ?? 0))
            throw new CliArgumentError(
              'Unknown help topic.',
              `Run ${executable} ${topics.join(' ')} --help.`,
            );
          continue;
        }
        topics.push(value);
        definition = definition.children[value];
        if (!definition) break;
      }
    }
    const help = topics.length ? commandHelp(topics, executable) : rootUsage(executable);
    if (!help) throw new CliArgumentError('Unknown help topic.', 'Run anhedral --help.');
    console.log(json ? JSON.stringify({ usage: help }) : help);
  }
  function selectDirectory(directory: string): void {
    try {
      process.chdir(directory);
    } catch {
      throw new CliArgumentError(
        'Working directory is unavailable.',
        'Choose an existing directory with --cwd <directory>.',
      );
    }
  }

  async function main(): Promise<void> {
    const global = globalArguments(input);
    [command, ...args] = global.args;
    json = global.json;
    if (json) {
      const end = args.indexOf('--');
      args.splice(end < 0 ? args.length : end, 0, '--json');
    }
    const topic =
      command === 'help' ? beforeSeparator(args).find((arg) => !arg.startsWith('-')) : command;
    if (
      topic &&
      topic !== 'completion' &&
      commandDefinition(topic) &&
      executableFor(topic) !== executable
    ) {
      throw new CliArgumentError(
        `The ${topic} command belongs to ${executableFor(topic)}.`,
        `Run ${executableFor(topic)} ${topic} --help.`,
        'UNKNOWN_COMMAND',
      );
    }
    args = inlineArguments(command, args);
    if (helpRequested()) return printHelp();
    validateCommand(command, args);
    if (['--version', '-v'].includes(command)) {
      console.log(json ? JSON.stringify({ version: GENERATOR_VERSION }) : GENERATOR_VERSION);
      return;
    }
    if (global.cwd) selectDirectory(global.cwd);
    if (global.quiet || json) process.env.ANHEDRAL_QUIET = '1';
    if (global.verbose && !json && !global.quiet) process.env.ANHEDRAL_VERBOSE = '1';
    const output = {
      json,
      quiet: global.quiet,
      human: global.human,
      nonInteractive: global.nonInteractive,
    };
    if (command === 'completion') {
      const shell = commandArguments(command, args).positional[0] as 'bash' | 'zsh';
      const script = completionScript(shell, executable);
      createReporter(output, () => script.trimEnd()).result({ shell, script });
      return;
    }
    await runCommand(command, args, output);
  }

  try {
    await main();
  } catch (error) {
    const failure = describeFailure(error, command);
    if (failure.nextAction === 'Run anhedral --help.')
      failure.nextAction = `Run ${executable} --help.`;
    console.error(
      json ? JSON.stringify(failure) : `Error: ${failure.error}\nNext: ${failure.nextAction}`,
    );
    process.exitCode = 1;
  }
}
