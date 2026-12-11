#!/usr/bin/env node
'use strict';

/**
 * GitScope CLI. Exit codes: 0 success, 1 usage error, 2 analysis error.
 */

const { spawn } = require('node:child_process');
const { run } = require('../index');
const { VERSION, HELP } = require('./cli-help');

class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

function positiveInteger(value, flag) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0 || String(parsed) !== String(value).trim()) {
    throw new UsageError(`${flag} must be a positive integer (received: ${value}).`);
  }
  return parsed;
}

function takeValue(args, index, flag, inlineValue) {
  if (inlineValue !== undefined) {
    if (inlineValue === '') throw new UsageError(`${flag} needs a value.`);
    return { value: inlineValue, next: index + 1 };
  }
  const value = args[index + 1];
  if (value === undefined || value.startsWith('-')) {
    throw new UsageError(`${flag} needs a value.`);
  }
  return { value, next: index + 2 };
}

function parseArgs(argv) {
  const options = {
    repo: '.',
    output: 'gitscope-report.html',
    poster: null,
    json: null,
    theme: 'dark',
    since: 90,
    maxFiles: 5000,
    exclude: [],
    open: false,
    help: false,
    version: false,
  };

  if (argv.includes('-h') || argv.includes('--help')) {
    options.help = true;
    return options;
  }
  if (argv.includes('-v') || argv.includes('--version')) {
    options.version = true;
    return options;
  }

  const positional = [];
  let optionsDone = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (optionsDone) {
      positional.push(arg);
      continue;
    }
    if (arg === '--') {
      optionsDone = true;
      continue;
    }

    const equals = arg.indexOf('=');
    const flag = equals > 0 ? arg.slice(0, equals) : arg;
    const inlineValue = equals > 0 ? arg.slice(equals + 1) : undefined;

    if (flag === '-o' || flag === '--output') {
      const taken = takeValue(argv, i, flag, inlineValue);
      options.output = taken.value;
      i = taken.next - 1;
    } else if (flag === '--poster') {
      const taken = takeValue(argv, i, flag, inlineValue);
      options.poster = taken.value;
      i = taken.next - 1;
    } else if (flag === '--json') {
      const taken = takeValue(argv, i, flag, inlineValue);
      options.json = taken.value;
      i = taken.next - 1;
    } else if (flag === '--theme') {
      const taken = takeValue(argv, i, flag, inlineValue);
      if (taken.value !== 'dark' && taken.value !== 'light') {
        throw new UsageError(`--theme must be "dark" or "light" (received: ${taken.value}).`);
      }
      options.theme = taken.value;
      i = taken.next - 1;
    } else if (flag === '--since') {
      const taken = takeValue(argv, i, flag, inlineValue);
      options.since = positiveInteger(taken.value, '--since');
      i = taken.next - 1;
    } else if (flag === '--max-files') {
      const taken = takeValue(argv, i, flag, inlineValue);
      options.maxFiles = positiveInteger(taken.value, '--max-files');
      i = taken.next - 1;
    } else if (flag === '--exclude') {
      const taken = takeValue(argv, i, flag, inlineValue);
      options.exclude.push(taken.value);
      i = taken.next - 1;
    } else if (flag === '--open') {
      if (inlineValue !== undefined) throw new UsageError('--open does not take a value.');
      options.open = true;
    } else if (arg.startsWith('-')) {
      throw new UsageError(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length > 1) {
    throw new UsageError(`Expected one repository path, received ${positional.length}: ${positional.join(', ')}`);
  }
  if (positional.length === 1) options.repo = positional[0];
  return options;
}

function openInBrowser(filePath) {
  try {
    let command;
    let args;
    if (process.platform === 'win32') {
      // explorer.exe accepts the path as a plain argument: no cmd shell, so a
      // path containing shell metacharacters cannot be reinterpreted.
      command = 'explorer.exe';
      args = [filePath];
    } else if (process.platform === 'darwin') {
      command = 'open';
      args = [filePath];
    } else {
      command = 'xdg-open';
      args = [filePath];
    }
    const child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: true });
    child.on('error', () => { /* opening is best-effort */ });
    child.unref();
  } catch (error) {
    // A report is still successfully generated if the browser cannot open.
  }
}

function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`gitscope: ${error.message}\nRun "node bin/gitscope.js --help" for usage.\n`);
    return 1;
  }

  if (options.help) {
    process.stdout.write(`${HELP}\n`);
    return 0;
  }
  if (options.version) {
    process.stdout.write(`gitscope ${VERSION}\n`);
    return 0;
  }

  try {
    const result = run(options.repo, options);
    const summary = result.report.summary;
    process.stdout.write(
      `Analyzed ${summary.commits} commits, ${summary.files} files and ${summary.lines} lines of code.\n`
      + `Report:   ${result.htmlPath}\n`
      + (result.posterPath ? `Poster:   ${result.posterPath}\n` : '')
      + (result.jsonPath ? `JSON:     ${result.jsonPath}\n` : '')
    );
    if (options.open) openInBrowser(result.htmlPath);
    return 0;
  } catch (error) {
    const detail = error && error.message ? error.message : String(error);
    process.stderr.write(`gitscope: analysis failed: ${detail}\n`);
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
