'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { renderHtml, embedJson, escapeHtml } = require('../lib/render');
const { analyze } = require('../lib/analyze');
const { collectGitData } = require('../lib/git');
const { createRepo } = require('./helpers');

function buildReport() {
  const repo = createRepo();
  try {
    repo.commit({ 'src/app.js': 'const x = 1;\nconsole.log(x);\n' }, 'feat: <script>alert("x")</script> & more');
    return analyze(collectGitData(repo.dir));
  } finally {
    repo.cleanup();
  }
}

test('embedJson and escapeHtml neutralize script breakout', () => {
  const escapedLessThan = `${String.fromCharCode(92)}u003c`;
  const embedded = embedJson({ text: '</script><img src=x onerror=alert(1)>' });
  assert.ok(embedded.includes(`${escapedLessThan}/script>`));
  assert.ok(!embedded.includes('</script>'));
  assert.equal(escapeHtml('<b>&"'), '&lt;b&gt;&amp;&quot;');
});

test('renderHtml produces one self-contained, accessible document', () => {
  const html = renderHtml(buildReport());
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('<style>'));
  assert.ok(html.includes('<script type="application/json" id="gitscope-data">'));
  assert.equal((html.match(/<\/script>/g) || []).length, 2);
  const hostile = renderHtml({
    meta: { repoName: '</script><img src=x onerror=alert(1)>', repoPath: '/tmp/a' },
    summary: {}, languages: [], files: [], contributors: [], timeline: [], hotspots: [], dependencies: [],
  });
  assert.ok(hostile.includes(`${String.fromCharCode(92)}u003c/script>`));
  assert.equal((hostile.match(/<\/script>/g) || []).length, 2);
  assert.ok(!/<script\s+src=/i.test(html));
  assert.ok(!/<link\s/i.test(html));
  assert.ok(!/@import/i.test(html));
  assert.ok(!/\bfetch\s*\(/.test(html));
  assert.ok(html.includes('aria-label="Toggle color theme"'));
  assert.ok(html.includes('aria-label="Filter files by path"'));
  assert.ok(html.includes('role="tooltip"'));
  assert.ok(html.includes('https://github.com/Feynman-13/gitscope'));
  assert.ok(html.includes('data-theme="dark"'));
});

test('renderHtml honors the theme option and empty reports', () => {
  const light = renderHtml(buildReport(), { theme: 'light' });
  assert.ok(light.includes('data-theme="light"'));
  const empty = renderHtml({
    meta: { repoName: 'empty', repoPath: '/tmp/empty', generatedAt: '2026-01-01T00:00:00Z' },
    summary: { commits: 0, files: 0, lines: 0, contributors: 0, languages: 0 },
    languages: [], files: [], contributors: [], timeline: [], hotspots: [], dependencies: [],
  });
  assert.ok(empty.includes('empty'));
  assert.ok(empty.includes('gitscope-data'));
});
