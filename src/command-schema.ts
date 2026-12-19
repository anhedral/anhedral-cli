/** Machine-readable option semantics; help is presentation, never parser input. */
export interface CommandOption {
  flag: string;
  aliases?: readonly string[];
  description: string;
  value?: string;
  arity?: 'required' | 'optional';
  repeatable?: boolean;
  hidden?: boolean;
  kind?: 'file' | 'directory' | 'value';
  choices?: readonly string[];
}

export interface CommandPositional {
  name: string;
  min: number;
  max: number;
  kind?: 'directory' | 'file' | 'capability' | 'component' | 'value';
  choices?: readonly string[];
}

export interface CommandDefinition {
  description: string;
  usage: string;
  options: readonly CommandOption[];
  examples: readonly string[];
  note?: string;
  children?: Readonly<Record<string, CommandDefinition>>;
  positional?: CommandPositional;
  conflicts?: readonly (readonly string[])[];
}

export const GLOBAL_OPTIONS: readonly CommandOption[] = [
  {
    flag: '--cwd',
    aliases: ['-c'],
    value: 'directory',
    kind: 'directory',
    arity: 'required',
    description: 'Run from a selected working directory.',
  },
  { flag: '--json', description: 'Return machine-readable output.' },
  { flag: '--human', description: 'Format output for people.' },
  { flag: '--non-interactive', description: 'Never prompt.' },
  {
    flag: '--quiet',
    aliases: ['-q'],
    description: 'Suppress human output; retain JSON and errors.',
  },
  { flag: '--verbose', description: 'Show local scaffolding tool output (human mode only).' },
  { flag: '--help', aliases: ['-h'], description: 'Show command help.' },
];

export function optionHelp(option: CommandOption): string {
  const flags = [...(option.aliases ?? []), option.flag].join(', ');
  const argument =
    option.arity === 'required'
      ? ` <${option.value}>`
      : option.arity === 'optional'
        ? ` [${option.value}]`
        : '';
  return `${flags}${argument}  ${option.description}`;
}

export function commandDefinition(command: string | undefined): CommandDefinition | undefined {
  return command && Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : undefined;
}

const catalogPins = {
  flag: '--catalog-pins',
  description: 'Use the CLI release’s exact baseline pins without registry lookup.',
};
const INIT_OPTIONS: readonly CommandOption[] = [
  {
    flag: '--target',
    value: 'target',
    arity: 'required',
    choices: ['self-hosted'],
    description: 'Generate the single-server web, API, PostgreSQL and SeaweedFS project.',
  },
  catalogPins,
  { flag: '--skip-install', description: 'Write source without installing dependencies.' },
  { flag: '--git', description: 'Initialize a local Git repository.' },
  { flag: '--no-git', description: 'Skip Git initialization.' },
  { flag: '--dry-run', description: 'Preview the foundation without writes or network.' },
];

export const COMMANDS: Readonly<Record<string, CommandDefinition>> = {
  completion: {
    description: 'Print an offline shell completion script.',
    usage: 'completion <bash|zsh>',
    options: [],
    positional: { name: 'shell', min: 1, max: 1, kind: 'value', choices: ['bash', 'zsh'] },
    examples: ['completion bash', 'completion zsh'],
    note: 'Prints the script only; never edits your shell profile.',
  },
  add: {
    description: 'Add workspace capabilities or set up Anhedral UI for React and Expo.',
    usage: 'add <capabilities...> [options] | add ui [component] [--dry-run]',
    options: [
      { flag: '--with-dependencies', description: 'Explicitly include missing prerequisites.' },
      catalogPins,
      { flag: '--skip-install', description: 'Write source without installing dependencies.' },
      {
        flag: '--dry-run',
        description: 'Preview every file and prerequisite without writes or network.',
      },
    ],
    children: {
      ui: {
        description: 'Set up React and Expo UI, or add an editable component.',
        usage: 'add ui [component] [--dry-run]',
        options: [
          { flag: '--dry-run', description: 'Show detected UI targets without network or writes.' },
          {
            flag: '--skip-install',
            description: 'Write UI configuration and source without running pnpm install.',
          },
        ],
        positional: { name: 'component', min: 0, max: 1, kind: 'component' },
        examples: ['add ui', 'add ui button', 'add ui button --dry-run --json'],
        note: 'Run from a React or Expo app, or from a workspace with apps/web and apps/mobile.',
      },
    },
    positional: { name: 'capabilities', min: 1, max: 50, kind: 'capability' },
    examples: [
      'add web api db auth',
      'add mobile desktop web-extension cli',
      'add api',
      'add ui accordion',
      'add storage',
      'add storage payment --with-dependencies --dry-run --json',
    ],
    note: 'Adds source and local configuration only. Existing edits are preserved. No provisioning, credential installation, migration or deployment.',
  },
  stack: {
    description: 'Inspect the workspace and its selected additions.',
    usage: 'stack <list|status|doctor|update>',
    options: [
      {
        flag: '--dry-run',
        description:
          'Preview source changes, dependency pins and lockfiles without writing project files.',
      },
      {
        flag: '--offline',
        description: 'Update source only. Skip registry and lockfile resolution.',
      },
      {
        flag: '--expect-plan',
        arity: 'required',
        value: 'sha256',
        description: 'Apply only the reviewed source update plan.',
      },
    ],
    children: {
      update: {
        description: 'Preview or apply managed source, dependency pins and lockfiles.',
        usage: 'stack update [--dry-run] [--expect-plan <sha256>] [--offline]',
        options: [
          {
            flag: '--dry-run',
            description:
              'Show current and proposed dependency pins, lockfile digests, source changes and conflicts.',
          },
          {
            flag: '--offline',
            description: 'Update source only, keeping dependency pins and lockfiles as they are.',
          },
          {
            flag: '--expect-plan',
            arity: 'required',
            value: 'sha256',
            description: 'Apply only if the reviewed update plan still matches.',
          },
        ],
        examples: ['stack update --dry-run --human', 'stack update --expect-plan <sha256> --json'],
      },
      list: {
        description: 'Show the Anhedral Stack foundation and optional additions.',
        usage: 'stack list',
        options: [],
        examples: ['stack list', 'stack list --json'],
      },
      status: {
        description: 'Inspect installed Anhedral Stack additions.',
        usage: 'stack status',
        options: [],
        examples: ['stack status --json'],
      },
      doctor: {
        description: 'Check source completeness and prerequisites.',
        usage: 'stack doctor',
        options: [],
        examples: ['stack doctor', 'stack doctor --json'],
      },
    },
    examples: ['stack list', 'stack status --json', 'stack doctor'],
    note: 'Installed source is not proof of live provider activation.',
  },
  init: {
    description: 'Create a blank pnpm and Turborepo workspace.',
    usage: 'init [all] [directory] [options]',
    options: INIT_OPTIONS,
    children: {
      all: {
        description: 'Create a full Turborepo with clients and core services. Add RTC separately.',
        usage: 'init all [directory] [options]',
        options: INIT_OPTIONS,
        positional: { name: 'directory', min: 0, max: 1, kind: 'directory' },
        examples: ['init all my-app --dry-run --json', 'init all my-app'],
      },
    },
    positional: { name: 'directory', min: 0, max: 1, kind: 'directory' },
    conflicts: [['--git', '--no-git']],
    examples: [
      'init my-app',
      'init my-app --dry-run --json',
      'init my-app --skip-install --no-git',
      'init my-app --target self-hosted',
    ],
    note: 'Generated source belongs to you. Application features, authentication, payments and hosting are your responsibility. Init never provisions or deploys resources.',
  },
};

/** Complete topic lookup; leaf options are contextual while parser acceptance stays compatible. */
export function commandTopic(topic: readonly string[]): CommandDefinition | undefined {
  let definition = commandDefinition(topic[0]);
  for (const part of topic.slice(1)) {
    if (!definition?.children || !Object.hasOwn(definition.children, part)) return undefined;
    const child = definition.children[part];
    definition = {
      ...child,
      note: child.note ?? definition.note,
      conflicts: child.conflicts ?? definition.conflicts,
    };
  }
  return definition;
}

/** Family options remain accepted before/after a child for existing scripts. */
export function commandOptions(command: string | undefined): readonly CommandOption[] {
  return [...(commandDefinition(command)?.options ?? []), ...GLOBAL_OPTIONS];
}
