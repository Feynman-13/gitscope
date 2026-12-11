'use strict';

/**
 * GitScope git layer.
 *
 * Every git invocation goes through execFileSync with an argument array. User
 * supplied paths are passed as `cwd` or as a plain argument — they are never
 * pasted into a shell string.
 */

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const COMMIT_MARKER = '__COMMIT__';
const FIELD_SEPARATOR = '\x1f';
const MAX_GIT_BUFFER = 64 * 1024 * 1024;

class GitError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'GitError';
    if (options.command) this.command = options.command;
    if (options.exitCode !== undefined) this.exitCode = options.exitCode;
    if (options.error) this.originalError = options.error;
  }
}

function describeStderr(stderr) {
  if (!stderr) return '';
  const text = Buffer.isBuffer(stderr) ? stderr.toString('utf8') : String(stderr);
  return text.replace(/\s+/g, ' ').trim();
}

function runGit(repo, args) {
  if (!Array.isArray(args) || args.length === 0) {
    throw new GitError('Internal error: no git arguments were supplied.', {
      command: 'git',
    });
  }

  const cwd = repo ? path.resolve(repo) : process.cwd();
  const command = `git ${args.join(' ')}`;

  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: MAX_GIT_BUFFER,
      windowsHide: true,
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new GitError(
        'Could not find the git executable. Install Git and make sure it is on your PATH.',
        { command, error }
      );
    }
    const detail = describeStderr(error.stderr) || describeStderr(error.stdout);
    const message = detail
      ? `Git command failed (${command}): ${detail}`
      : `Git command failed (${command}): ${error.message || 'unknown error'}`;
    throw new GitError(message, {
      command,
      exitCode: error.status,
      error,
    });
  }
}

/** Run a git command that is allowed to fail (e.g. on an empty repository). */
function tryGit(repo, args, fallback = '') {
  try {
    return runGit(repo, args);
  } catch (error) {
    if (error instanceof GitError) return fallback;
    return fallback;
  }
}

function toInteger(value) {
  const parsed = Number.parseInt(String(value).trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/** Git C-style quotes paths containing tabs, newlines or non-ASCII bytes. */
function unquotePath(value) {
  if (value.length < 2 || value[0] !== '"' || value[value.length - 1] !== '"') {
    return value;
  }
  const escapes = {
    n: '\n',
    r: '\r',
    t: '\t',
    b: '\b',
    f: '\f',
    v: '\v',
    a: '\x07',
    '\\': '\\',
    '"': '"',
  };
  let output = '';
  for (let i = 1; i < value.length - 1; i += 1) {
    const char = value[i];
    if (char !== '\\') {
      output += char;
      continue;
    }
    const next = value[i + 1];
    if (next === undefined) break;
    i += 1;
    if (Object.prototype.hasOwnProperty.call(escapes, next)) {
      output += escapes[next];
    } else if (/[0-7]/.test(next)) {
      let octal = next;
      while (octal.length < 3 && /[0-7]/.test(value[i + 1] || '')) {
        octal += value[i + 1];
        i += 1;
      }
      output += String.fromCharCode(Number.parseInt(octal, 8));
    } else {
      output += next;
    }
  }
  return output;
}

/**
 * Parse `git log --numstat --pretty=format:__COMMIT__...` output.
 * Binary changes use `-` for both counts and are kept as zero-line changes.
 */
function parseNumstatLog(text) {
  const commits = [];
  let current = null;

  for (const rawLine of String(text || '').split(/\r?\n/)) {
    if (rawLine.startsWith(COMMIT_MARKER)) {
      const fields = rawLine.slice(COMMIT_MARKER.length).split(FIELD_SEPARATOR);
      current = {
        hash: fields[0] || '',
        author: fields[1] || '',
        email: fields[2] || '',
        date: fields[3] || '',
        subject: fields.slice(4).join(FIELD_SEPARATOR),
        files: [],
      };
      commits.push(current);
      continue;
    }
    if (!current || !rawLine.trim()) continue;

    const columns = rawLine.split('\t');
    if (columns.length < 3) continue;
    const binary = columns[0].trim() === '-' || columns[1].trim() === '-';
    current.files.push({
      path: unquotePath(columns.slice(2).join('\t')),
      added: binary ? 0 : toInteger(columns[0]),
      deleted: binary ? 0 : toInteger(columns[1]),
      binary,
    });
  }

  return commits;
}

/** Parse `git shortlog -sne HEAD` output into { name, email, count }. */
function parseShortlog(text) {
  const entries = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const match = line.match(/^\s*(\d+)\s+(.+?)\s+<([^>]*)>\s*$/);
    if (match) {
      entries.push({
        count: toInteger(match[1]),
        name: match[2].trim(),
        email: match[3].trim(),
      });
      continue;
    }
    const countOnly = line.match(/^\s*(\d+)\s+(.+?)\s*$/);
    if (countOnly) {
      entries.push({
        count: toInteger(countOnly[1]),
        name: countOnly[2].trim(),
        email: '',
      });
    }
  }
  return entries;
}

/** Split NUL-delimited `git ls-files -z` output. */
function parseFileList(text) {
  return String(text || '')
    .split('\0')
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Collect the raw repository data needed by analyze().
 *
 * Returns a plain, JSON-serialisable object. Empty repositories are valid and
 * produce zero commits; non-repositories and unreadable paths throw GitError.
 */
function collectGitData(repo = '.', opts = {}) {
  const repoPath = path.resolve(repo || '.');
  if (!fs.existsSync(repoPath)) {
    throw new GitError(`Repository path does not exist: ${repoPath}`);
  }
  if (!fs.statSync(repoPath).isDirectory()) {
    throw new GitError(`Repository path is not a directory: ${repoPath}`);
  }

  const insideWorkTree = tryGit(repoPath, ['rev-parse', '--is-inside-work-tree']).trim();
  if (insideWorkTree !== 'true') {
    throw new GitError(`Not a git repository: ${repoPath}`);
  }

  const hasHead = Boolean(tryGit(repoPath, ['rev-parse', '--verify', 'HEAD']).trim());
  const logArgs = [
    'log',
    '--no-renames',
    '--numstat',
    `--pretty=format:${COMMIT_MARKER}%H${FIELD_SEPARATOR}%an${FIELD_SEPARATOR}%ae${FIELD_SEPARATOR}%aI${FIELD_SEPARATOR}%s`,
  ];

  const rawLog = hasHead ? runGit(repoPath, logArgs) : '';
  const rawFiles = tryGit(repoPath, ['ls-files', '-z']);
  const rawShortlog = hasHead ? tryGit(repoPath, ['shortlog', '-sne', 'HEAD']) : '';
  const rawCount = hasHead ? tryGit(repoPath, ['rev-list', '--count', 'HEAD'], '0') : '0';
  const rawDates = hasHead ? tryGit(repoPath, ['log', '--format=%aI', '--all']) : '';

  return {
    repoPath,
    repoName: path.basename(repoPath) || repoPath,
    generatedAt: new Date().toISOString(),
    commits: parseNumstatLog(rawLog),
    trackedFiles: parseFileList(rawFiles),
    shortlog: parseShortlog(rawShortlog),
    commitCount: toInteger(rawCount.trim()),
    allDates: String(rawDates || '')
      .split(/\r?\n/)
      .map((date) => date.trim())
      .filter(Boolean),
    options: {
      since: opts && opts.since,
      maxFiles: opts && opts.maxFiles,
      exclude: opts && opts.exclude,
    },
  };
}

module.exports = {
  runGit,
  collectGitData,
  parseNumstatLog,
  parseShortlog,
  parseFileList,
  unquotePath,
  GitError,
};
