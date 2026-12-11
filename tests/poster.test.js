'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { renderPoster, escapeXml, truncate, FOOTER_URL } = require('../lib/poster');
const { analyze } = require('../lib/analyze');
const { collectGitData } = require('../lib/git');
const { createRepo } = require('./helpers');

function buildReport() {
  const repo = createRepo();
  try {
    repo.commit({
      'src/app.js': 'const a = 1;\n',
      'src/util.py': 'value = 1\n',
    }, 'initial commit');
    return analyze(collectGitData(repo.dir));
  } finally {
    repo.cleanup();
  }
}

test('renderPoster creates a 1200x630 SVG with stats, bars and backlink', () => {
  const svg = renderPoster(buildReport());
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.includes('width="1200" height="630"'));
  assert.ok(svg.includes('Made with GitScope'));
  assert.ok(svg.includes(`href="${FOOTER_URL}"`));
  assert.ok(svg.includes('LANGUAGE MIX'));
  assert.ok(svg.includes('url(#gs-bg)'));
  assert.ok(svg.includes('#e7c628') || svg.includes('#5fa8d3'), 'language colors should be present');
  assert.ok(!/<image\s/i.test(svg));
  assert.ok(!/<foreignObject/i.test(svg));
  assert.ok(svg.trim().endsWith('</svg>'));
});

test('renderPoster XML-escapes untrusted text', () => {
  const report = {
    meta: { repoName: '<script>& "quotes"', repoPath: '/tmp/a&b' },
    summary: { commits: 1, files: 1, lines: 1, contributors: 1 },
    languages: [{ name: 'Java<script>', lines: 1, percent: 100, color: '#fff"onload="x' }],
  };
  const svg = renderPoster(report);
  assert.ok(svg.includes('&lt;script&gt;&amp; &quot;quotes&quot;'));
  assert.ok(!svg.includes('<script>'));
  assert.ok(!svg.includes('onload="x"'));
  assert.equal(escapeXml(`<&"'`), '&lt;&amp;&quot;&apos;');
  assert.equal(truncate('abcdef', 4), 'abc…');
});

test('renderPoster handles an empty report', () => {
  const svg = renderPoster({ meta: {}, summary: {}, languages: [] });
  assert.ok(svg.includes('No code files yet'));
  assert.ok(svg.includes('</svg>'));
});
