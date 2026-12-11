'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { collectGitData, runGit, parseNumstatLog, parseShortlog, unquotePath } = require('../lib/git');
const { createRepo, createNonRepo, dateDaysAgo } = require('./helpers');

test('runGit passes arguments safely and returns stdout', () => {
  const repo = createRepo();
  try {
    const output = runGit(repo.dir, ['rev-parse', '--is-inside-work-tree']);
    assert.match(output, /true/);
    assert.throws(() => runGit(repo.dir, ['definitely-not-a-git-command']), /Git command failed/);
  } finally {
    repo.cleanup();
  }
});

test('collectGitData parses commits, numstat, subjects and tracked files', () => {
  const repo = createRepo('gitscope repo with spaces-');
  try {
    repo.commit({
      'src/app.js': 'const one = 1;\nconst two = 2;\n',
      'README.md': '# Hello\n',
    }, 'feat: add </script> & "quotes"', { date: dateDaysAgo(2) });
    repo.commit({ 'src/app.js': 'const one = 1;\nconst two = 2;\nconst three = 3;\n' }, 'chore: extend app');

    const data = collectGitData(repo.dir);
    assert.equal(data.commitCount, 2);
    assert.equal(data.commits.length, 2);
    const first = data.commits.find((commit) => commit.subject.includes('</script>'));
    assert.ok(first, 'the weird-subject commit must be parsed');
    assert.match(first.subject, /<\/script> & "quotes"/);
    assert.equal(first.files.length, 2);
    assert.ok(first.files.some((file) => file.path === 'src/app.js'));
    assert.ok(data.trackedFiles.includes('src/app.js'));
    assert.equal(data.shortlog[0].name, 'Ada Lovelace');
    assert.equal(data.shortlog[0].count, 2);
    assert.equal(data.allDates.length, 2);
    assert.equal(path.basename(data.repoPath), path.basename(repo.dir));
  } finally {
    repo.cleanup();
  }
});

test('collectGitData keeps binary numstat lines as zero-line changes', () => {
  const repo = createRepo();
  try {
    repo.write('logo.bin', Buffer.from([0, 1, 2, 0, 255]));
    repo.git(['add', '-A']);
    repo.git(['commit', '-q', '--no-gpg-sign', '-m', 'add binary']);
    const data = collectGitData(repo.dir);
    const binary = data.commits[0].files.find((file) => file.path === 'logo.bin');
    assert.ok(binary, 'binary file should be present in numstat');
    assert.equal(binary.binary, true);
    assert.equal(binary.added, 0);
    assert.equal(binary.deleted, 0);
  } finally {
    repo.cleanup();
  }
});

test('collectGitData reports non-repositories and missing paths clearly', () => {
  const nonRepo = createNonRepo();
  try {
    assert.throws(() => collectGitData(nonRepo.dir), /Not a git repository/);
  } finally {
    nonRepo.cleanup();
  }
  assert.throws(() => collectGitData(path.join(nonRepo.dir, 'missing')), /does not exist/);
});

test('collectGitData handles an empty repository', () => {
  const repo = createRepo();
  try {
    const data = collectGitData(repo.dir);
    assert.equal(data.commitCount, 0);
    assert.deepEqual(data.commits, []);
    assert.deepEqual(data.trackedFiles, []);
    assert.deepEqual(data.shortlog, []);
  } finally {
    repo.cleanup();
  }
});

test('git parsers handle separators in subjects and C-quoted paths', () => {
  const log = '__COMMIT__abc\x1fAda\x1fada@example.com\x1f2026-01-01T00:00:00Z\x1fweird\x1fsubject\n'
    + '2\t1\tsrc/app.js\n'
    + '-\t-\t"a\\tb"\n';
  const commits = parseNumstatLog(log);
  assert.equal(commits.length, 1);
  assert.equal(commits[0].subject, 'weird\x1fsubject');
  assert.equal(commits[0].files[0].path, 'src/app.js');
  assert.equal(commits[0].files[1].path, 'a\tb');
  assert.equal(commits[0].files[1].binary, true);
  assert.equal(parseShortlog('     3\tAda Lovelace <ada@example.com>\n')[0].count, 3);
  assert.equal(unquotePath('"normal"'), 'normal');
});
