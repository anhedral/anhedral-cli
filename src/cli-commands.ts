import { runStackUpdate } from './composition/update.js';
import { runCapabilityCommand } from './composition/command.js';
import { commandArgumentError, commandArguments } from './cli-arguments.js';
import { scaffoldLaunchProject, parseAnhedralStackOptions } from './launch.js';
import type { OutputOptions } from './cli-output.js';

export async function runCommand(
  command: string,
  args: string[],
  output: OutputOptions,
): Promise<void> {
  if (command === 'stack' && commandArguments('stack', args).positional[0] === 'update')
    return runStackUpdate(args, output);
  if (command === 'add' || command === 'stack') return runCapabilityCommand(command, args, output);
  if (command !== 'init')
    throw commandArgumentError(command, 'Use init, add or stack. Run anhedral --help.');
  let options;
  try {
    options = parseAnhedralStackOptions(args);
  } catch (error) {
    throw commandArgumentError('init', error instanceof Error ? error.message : String(error));
  }
  await scaffoldLaunchProject(options, undefined, output);
}
