#!/usr/bin/env node
import { runCli } from './cli-entry.js';
import { runCommand } from './cli-commands.js';

await runCli('anhedral', runCommand);
