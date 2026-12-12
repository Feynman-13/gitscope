'use strict';

const VERSION = require('../package.json').version;

const HELP = `GitScope ${VERSION}
See your codebase at a glance. One command turns any local git repository
into a beautiful, interactive, shareable, self-contained HTML map.

Usage:
  node bin/gitscope.js [repo-path] [options]

Arguments:
  repo-path              Repository to analyze (default: current directory)

Options:
  -o, --output <file>    HTML report path (default: gitscope-report.html)
      --poster <file>    Also write a shareable 1200x630 SVG poster
      --json <file>      Also write the raw analysis as JSON
      --theme dark|light Initial HTML theme (default: dark)
      --since <days>     Hotspot window in days (default: 90)
      --max-files <n>    Maximum files to analyze (default: 5000)
      --exclude <glob>   Skip paths matching a glob (repeatable)
      --open             Open the generated report in your browser
  -h, --help             Show this help
  -v, --version          Show version

Exit codes:
  0  success
  1  usage error
  2  analysis error

Examples:
  node bin/gitscope.js /path/to/repo -o report.html
  node bin/gitscope.js . --poster poster.svg --json stats.json --open
  node bin/gitscope.js . --theme light --since 30 --max-files 500
  node bin/gitscope.js . --exclude node_modules --exclude "dist/**"

GitScope has zero dependencies and never contacts the network.
Project: https://github.com/Feynman-13/gitscope`;

module.exports = { VERSION, HELP };
