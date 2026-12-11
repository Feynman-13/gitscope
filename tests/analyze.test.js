'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { analyze, languageFor, countLines, buildTimeline } = require('../lib/analyze');
const { collectGitData } = require('../lib/git');
const { createRepo, dateDaysAgo } = require('./helpers');

function buildFixtureRepo() {
  const repo = createRepo();
  repo.commit({
    'src/main.js': 'const a = 1;\nconst b = 2;\nconst c = 3;\n',
    'README.md': '# Project\n\nHello.\n',
    'package.json': JSON.stringify({ dependencies: { chalk: '^5.0.0' }, devDependencies: { jest: '^29.0.0' } }),
  }, 'initial commit', { date: dateDaysAgo(200) });
  repo.commit({
    'src/main.js': 'const a = 1;\nconst b = 2;\nconst c = 3;\nconst d = 4;\n',
    'src/util.ts': 'export const x: number = 1;\n',
    'requirements.txt': 'flask==2.3.0\nrequests>=2.0\n',
    'Cargo.toml': '[dependencies]\nserde = "1.0"\n',
    'go.mod': 'module example.com/demo\n\ngo 1.21\n\nrequire github.com/spf13/cobra v1.7.0\n',
    'pyproject.toml': '[tool.poetry.dependencies]\npython = "^3.11"\nrich = "^13.0"\n',
  }, 'feat: expand codebase', {
    date: dateDaysAgo(1),
    author: { name: 'Bob Builder', email: 'bob@example.com' },
  });
  repo.commit({ 'notes.md': 'A note.\n' }, 'docs: add notes', { date: dateDaysAgo(1) });
  return repo;
}

function reportFor(repo, opts = {}) {
  return analyze(collectGitData(repo.dir), opts);
}

test('analyze computes summary, languages and per-file metrics', () => {
  const repo = buildFixtureRepo();
  try {
    const report = reportFor(repo);
    assert.equal(report.summary.commits, 3);
    assert.equal(report.summary.files, 9);
    assert.equal(report.summary.lines, 22);
    assert.ok(report.summary.churn > 0);

    const main = report.files.find((file) => file.path === 'src/main.js');
    assert.equal(main.lines, 4);
    assert.equal(main.commits, 2);
    assert.equal(main.language, 'JavaScript');
    assert.ok(main.churn > 0);

    const names = report.languages.map((language) => language.name);
    assert.ok(names.includes('JavaScript'));
    assert.ok(names.includes('TypeScript'));
    assert.ok(names.includes('Markdown'));
    assert.ok(names.includes('JSON'));
    assert.equal(report.languages.reduce((sum, language) => sum + language.percent, 0) > 99, true);
    assert.equal(report.meta.truncated, false);
  } finally {
    repo.cleanup();
  }
});

test('analyze computes contributors, timeline and recent hotspots', () => {
  const repo = buildFixtureRepo();
  try {
    const report = reportFor(repo, { since: 30 });
    const ada = report.contributors.find((person) => person.name === 'Ada Lovelace');
    const bob = report.contributors.find((person) => person.name === 'Bob Builder');
    assert.equal(ada.commits, 2);
    assert.equal(bob.commits, 1);
    assert.equal(bob.initials, 'BB');

    assert.equal(report.timeline.length, 18);
    assert.equal(report.timeline.reduce((sum, point) => sum + point.commits, 0), 3);
    assert.ok(report.hotspots.length > 0);
    assert.ok(report.hotspots.some((hotspot) => hotspot.path === 'src/main.js'));
    assert.ok(report.hotspots.every((hotspot) => hotspot.changes > 0));

    const narrowWindow = reportFor(repo, { since: 1 });
    assert.ok(Array.isArray(narrowWindow.hotspots));
  } finally {
    repo.cleanup();
  }
});

test('analyze reads dependency hints from all supported manifests', () => {
  const repo = buildFixtureRepo();
  try {
    const report = reportFor(repo);
    const ecosystems = report.dependencies.map((group) => group.ecosystem);
    assert.ok(ecosystems.includes('npm'));
    assert.ok(ecosystems.includes('PyPI'));
    assert.ok(ecosystems.includes('crates.io'));
    assert.ok(ecosystems.includes('Go modules'));
    assert.ok(ecosystems.includes('Python'));
    const npm = report.dependencies.find((group) => group.source === 'package.json');
    assert.ok(npm.items.some((item) => item.name === 'chalk' && item.version === '^5.0.0'));
  } finally {
    repo.cleanup();
  }
});

test('analyze handles missing files, binary files and max-files', () => {
  const repo = buildFixtureRepo();
  try {
    repo.write('image.png', Buffer.from([137, 80, 78, 71, 0, 1, 2]));
    repo.git(['add', '-A']);
    repo.git(['commit', '-q', '--no-gpg-sign', '-m', 'add image']);
    fs.unlinkSync(path.join(repo.dir, 'notes.md'));

    const report = reportFor(repo, { maxFiles: 3 });
    assert.equal(report.meta.truncated, true);
    assert.equal(report.summary.analyzedFiles, 3);
    assert.equal(report.summary.files, 10);

    const missing = report.files.find((file) => file.path === 'notes.md');
    assert.ok(missing, 'deleted-but-tracked file should still appear');
    assert.equal(missing.missing, true);
    assert.equal(missing.lines, 0);

    const binary = report.files.find((file) => file.path === 'image.png');
    assert.equal(binary.binary, true);
    assert.equal(binary.lines, 0);
  } finally {
    repo.cleanup();
  }
});

test('analyze skips paths matched by exclude globs', () => {
  const repo = createRepo();
  try {
    repo.commit({
      'src/main.js': 'const a = 1;\n',
      'node_modules/left-pad/index.js': 'module.exports = 1;\n',
      'dist/app.js': 'console.log(1);\n',
      'package-lock.json': '{}\n',
      'src/generated/api.js': 'export const api = 1;\n',
    }, 'initial commit');

    const report = reportFor(repo, {
      exclude: ['node_modules', 'dist/**', 'package-lock.json', '*/generated/*.js'],
    });

    assert.deepEqual(report.files.map((file) => file.path), ['src/main.js']);
    assert.equal(report.summary.files, 1);
    assert.equal(report.summary.analyzedFiles, 1);
    assert.equal(report.meta.truncated, false);
    assert.ok(report.hotspots.every((hotspot) => hotspot.path === 'src/main.js'));
    assert.deepEqual(report.languages.map((language) => language.name), ['JavaScript']);

    const untouched = reportFor(repo);
    assert.equal(untouched.summary.files, 5);
    assert.equal(untouched.files.length, 5);
  } finally {
    repo.cleanup();
  }
});

test('language and line helpers cover special cases', () => {
  assert.equal(languageFor('Dockerfile'), 'Dockerfile');
  assert.equal(languageFor('Makefile'), 'Makefile');
  assert.equal(languageFor('a/b/archive.tar.gz'), 'Other');
  assert.equal(countLines(Buffer.from('a\r\nb\rc\n')), 3);
  assert.equal(countLines(Buffer.from('')), 0);
  assert.equal(countLines(Buffer.from([1, 0, 2])), 0);
  assert.equal(buildTimeline([]).length, 18);
});
