'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { createRepo, createNonRepo } = require('./helpers');

const BIN = path.resolve(__dirname, '..', 'bin', 'gitscope.js');

function cli(args, cwd) {
  return spawnSync(process.execPath, [BIN, ...args], {
    cwd: cwd || process.cwd(),
    encoding: 'utf8',
    windowsHide: true,
  });
}

test('CLI writes HTML, poster and JSON and exits 0', () => {
  const repo = createRepo('gitscope cli space-');
  try {
    repo.commit({ 'src/app.js': 'const answer = 42;\n', 'README.md': '# Demo\n' }, 'initial commit');
    const out = path.join(repo.dir, 'report.html');
    const poster = path.join(repo.dir, 'poster.svg');
    const json = path.join(repo.dir, 'stats.json');
    const result = cli([repo.dir, '-o', out, '--poster', poster, '--json', json, '--theme', 'light', '--since', '30', '--max-files', '100'], repo.dir);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Analyzed 1 commits/);
    assert.ok(fs.existsSync(out));
    assert.ok(fs.existsSync(poster));
    assert.ok(fs.existsSync(json));
    assert.ok(fs.readFileSync(out, 'utf8').startsWith('<!doctype html>'));
    assert.ok(fs.readFileSync(out, 'utf8').includes('data-theme="light"'));
    assert.ok(fs.readFileSync(poster, 'utf8').includes('width="1200"'));
    const stats = JSON.parse(fs.readFileSync(json, 'utf8'));
    assert.equal(stats.summary.commits, 1);
    assert.equal(stats.meta.sinceDays, 30);
  } finally {
    repo.cleanup();
  }
});

test('CLI supports help, version and default output path', () => {
  const repo = createRepo();
  try {
    repo.commit({ 'a.js': 'let a = 1;\n' }, 'commit');
    const help = cli(['--help'], repo.dir);
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage:/);
    const version = cli(['-v'], repo.dir);
    assert.equal(version.status, 0, version.stderr);
    assert.match(version.stdout, /^gitscope \d+\.\d+\.\d+/);

    const result = cli([], repo.dir);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(fs.existsSync(path.join(repo.dir, 'gitscope-report.html')));
  } finally {
    repo.cleanup();
  }
});

test('CLI applies repeatable --exclude flags', () => {
  const repo = createRepo('gitscope cli exclude-');
  try {
    repo.commit({
      'src/app.js': 'const answer = 42;\n',
      'dist/app.js': 'const bundled = 1;\n',
      'package-lock.json': '{}\n',
    }, 'initial commit');
    const out = path.join(repo.dir, 'report.html');
    const json = path.join(repo.dir, 'stats.json');
    const result = cli([
      repo.dir, '-o', out, '--json', json,
      '--exclude', 'dist', '--exclude=package-lock.json',
    ], repo.dir);

    assert.equal(result.status, 0, result.stderr);
    const stats = JSON.parse(fs.readFileSync(json, 'utf8'));
    assert.deepEqual(stats.files.map((file) => file.path), ['src/app.js']);
    assert.equal(stats.summary.files, 1);
  } finally {
    repo.cleanup();
  }
});

test('CLI returns 1 for usage errors', () => {
  const nonRepo = createNonRepo();
  try {
    for (const args of [['--nope'], ['--theme', 'blue'], ['--since', 'abc'], ['--max-files', '0'], ['--output'], ['--exclude'], ['a', 'b']]) {
      const result = cli(args, nonRepo.dir);
      assert.equal(result.status, 1, `args ${args.join(' ')} should fail with 1: ${result.stderr}`);
      assert.match(result.stderr, /gitscope:/);
    }
  } finally {
    nonRepo.cleanup();
  }
});

test('CLI returns 2 for analysis errors with a clear message', () => {
  const nonRepo = createNonRepo();
  try {
    const result = cli([nonRepo.dir, '-o', path.join(nonRepo.dir, 'out.html')], nonRepo.dir);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /analysis failed/);
    assert.match(result.stderr, /Not a git repository/);
  } finally {
    nonRepo.cleanup();
  }
});
