#!/usr/bin/env node
import { runCli } from './cli-entry.js';
import { runPlatformCommand } from './platform/command.js';

await runCli('anhedral-platform', runPlatformCommand);
