'use strict';

/**
 * GitScope programmatic API.
 *
 *   const { run, analyze, renderHtml, renderPoster, collectGitData } = require('gitscope');
 *   const { report, html, htmlPath } = run('/path/to/repo', { output: 'report.html' });
 */

const fs = require('node:fs');
const path = require('node:path');

const { collectGitData } = require('./lib/git');
const { analyze } = require('./lib/analyze');
const { renderHtml } = require('./lib/render');
const { renderPoster } = require('./lib/poster');

function writeText(filePath, content) {
  const target = path.resolve(filePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
  return target;
}

/**
 * Run the full pipeline: collect, analyze, render and write the chosen files.
 * Returns the report, generated strings and absolute output paths.
 */
function run(repo = '.', opts = {}) {
  const options = opts || {};
  const gitData = collectGitData(repo, options);
  const report = analyze(gitData, options);
  const html = renderHtml(report, options);
  const htmlPath = writeText(options.output || 'gitscope-report.html', html);

  const result = {
    report,
    html,
    htmlPath,
    poster: null,
    posterPath: null,
    jsonPath: null,
  };

  if (options.json) {
    result.jsonPath = writeText(options.json, `${JSON.stringify(report, null, 2)}\n`);
  }
  if (options.poster) {
    result.poster = renderPoster(report, options);
    result.posterPath = writeText(options.poster, result.poster);
  }
  return result;
}

module.exports = { analyze, renderHtml, renderPoster, collectGitData, run };
