import {
  COMMANDS,
  GLOBAL_OPTIONS,
  optionHelp,
  commandTopic,
  executableFor,
  type Executable,
} from '../command-schema.js';
export const COMMAND_HELP = Object.fromEntries(
  Object.entries(COMMANDS).map(([name, entry]) => [
    name,
    { ...entry, options: entry.options.map(optionHelp) },
  ]),
);
export function commandHelp(
  command: string | readonly string[],
  executable?: Executable,
): string | undefined {
  const topic = typeof command === 'string' ? command.trim().split(/\s+/) : command;
  const binary = executable ?? executableFor(topic[0]);
  const entry = commandTopic(topic);
  if (!entry) return undefined;
  const children = entry.children
    ? '\nCommands:\n' +
      Object.entries(entry.children)
        .map(([name, child]) => `  ${name.padEnd(10)} ${child.description}`)
        .join('\n') +
      '\n'
    : '';
  const examples = entry.examples.length
    ? '\nExamples:\n' + entry.examples.map((example) => `  ${binary} ${example}`).join('\n') + '\n'
    : '';
  return `${entry.description}\n\nUsage: ${binary} ${entry.usage}\n${children}${examples}\nOptions:\n${[
    ...entry.options,
    ...GLOBAL_OPTIONS,
  ]
    .filter((option) => !option.hidden)
    .map((option) => `  ${optionHelp(option)}`)
    .join(
      '\n',
    )}\n${entry.note ? `\n${entry.note}\n` : ''}\nDocs: https://github.com/anhedral/anhedral-cli#readme\n`;
}
export const STANDARD_USAGE = `Anhedral CLI — project source generation

Usage: anhedral <command> [options]

Project source:
  init          Create a blank Turborepo workspace.
  add           Add clients, API, database, auth or cloud services.
  stack         Inspect, update or diagnose the Anhedral Stack.

  completion    Print Bash or zsh completion without editing profiles.

Examples:
  anhedral init my-app
  anhedral add backend --dry-run
  anhedral stack list

Global options:
${GLOBAL_OPTIONS.map((option) => '  ' + optionHelp(option)).join('\n')}
  -v, --version  Show the CLI version.

Run anhedral <command> --help for options and examples.
Docs: https://github.com/anhedral/anhedral-cli#readme
Issues: https://github.com/anhedral/anhedral-cli/issues
`;

export function rootUsage(executable: Executable): string {
  if (executable === 'anhedral') return STANDARD_USAGE;
  return `Anhedral Platform client

Usage: anhedral-platform <command> [options]

Platform commands:
  login/logout  Approve or revoke a CLI session.
  whoami        Inspect the current identity and optional local context.
  messages      Read or post to project channels.
  workspace     Discover project tools and call them with JSON on stdin.
  reports       Submit handoffs, connect MCP or deliver decision events.
  projects      List or create Platform projects.
  link/unlink   Select an existing project or remove its local link.
  source        Upload source or inspect its receipt.
  deploy        Plan, prepare or inspect a candidate; never activates it.
  env           Import private configuration or list variable metadata.
  staging       Deploy verified candidates to persistent staging.
  production    Publish ready candidates with current project permissions.
  logs          Read redacted runtime logs for a linked project.

  completion    Print Bash or zsh completion.

Global options:
${GLOBAL_OPTIONS.map((option) => '  ' + optionHelp(option)).join('\n')}
  -v, --version  Show the client version.

Run anhedral-platform <command> --help for options and examples.
`;
}
