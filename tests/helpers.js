'use strict';

/** Test helpers: real, disposable git repositories (no committed fixtures). */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function git(repo, args, extraEnv = {}) {
  return execFileSync('git', args, {
    cwd: repo,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
    env: { ...process.env, ...extraEnv },
  });
}

function createRepo(prefix = 'gitscope-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));

  function write(file, content) {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
    return target;
  }

  function commit(files, message, options = {}) {
    for (const [file, content] of Object.entries(files || {})) write(file, content);
    git(dir, ['add', '-A']);
    const env = {};
    if (options.date) {
      env.GIT_AUTHOR_DATE = options.date;
      env.GIT_COMMITTER_DATE = options.date;
    }
    if (options.author) {
      env.GIT_AUTHOR_NAME = options.author.name;
      env.GIT_AUTHOR_EMAIL = options.author.email;
      env.GIT_COMMITTER_NAME = options.author.name;
      env.GIT_COMMITTER_EMAIL = options.author.email;
    }
    git(dir, ['commit', '-q', '--no-gpg-sign', '-m', message], env);
  }

  const repo = {
    dir,
    write,
    commit,
    git: (args, env) => git(dir, args, env),
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };

  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.name', 'Ada Lovelace']);
  git(dir, ['config', 'user.email', 'ada@example.com']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  return repo;
}

function createNonRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitscope-nonrepo-'));
  return {
    dir,
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

function dateDaysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

module.exports = { createRepo, createNonRepo, dateDaysAgo, git };
