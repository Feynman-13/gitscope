'use strict';

/**
 * GitScope analysis layer: turns raw git data plus the working tree into a
 * deterministic, JSON-serialisable report consumed by the HTML/SVG renderers.
 */

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SINCE_DAYS = 90;
const DEFAULT_MAX_FILES = 5000;
const MAX_MANIFEST_BYTES = 2 * 1024 * 1024;

// Curated, high-contrast palette that reads well on both dark and light UI.
const LANGUAGE_STYLES = {
  JavaScript: '#e7c628',
  TypeScript: '#4f9ee8',
  JSX: '#61dafb',
  JSON: '#a3b1c6',
  Markdown: '#9b8cff',
  HTML: '#ff7a59',
  CSS: '#b07bff',
  SCSS: '#ff79b0',
  Python: '#5fa8d3',
  Go: '#5ed3c6',
  Rust: '#f29f70',
  Java: '#ff8a65',
  C: '#8fb8e8',
  'C++': '#7fa6ff',
  'C#': '#b98cff',
  Ruby: '#ef6b6b',
  PHP: '#9aa7f5',
  Swift: '#ff9360',
  Kotlin: '#c792ea',
  Shell: '#8fd694',
  YAML: '#e0b96b',
  TOML: '#d9a06b',
  XML: '#d0a86b',
  SQL: '#7fd0c0',
  Vue: '#67d6a0',
  Svelte: '#ff6b6b',
  Lua: '#7aa2f7',
  Dart: '#6ec4f5',
  R: '#78b6e8',
  Dockerfile: '#6ea8ff',
  Makefile: '#c8a97e',
  CMake: '#b9c46b',
  'Git Ignore': '#94a3b8',
  Other: '#94a3b8',
};

const EXTENSION_LANGUAGE = {
  js: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  jsx: 'JSX', ts: 'TypeScript', mts: 'TypeScript', cts: 'TypeScript', tsx: 'TypeScript',
  json: 'JSON', jsonc: 'JSON', md: 'Markdown', markdown: 'Markdown',
  html: 'HTML', htm: 'HTML', xhtml: 'HTML',
  css: 'CSS', scss: 'SCSS', sass: 'SCSS', less: 'CSS',
  py: 'Python', pyw: 'Python', ipynb: 'JSON',
  go: 'Go', rs: 'Rust', java: 'Java', kt: 'Kotlin', kts: 'Kotlin',
  c: 'C', h: 'C', cpp: 'C++', cc: 'C++', cxx: 'C++', hpp: 'C++', hh: 'C++', hxx: 'C++',
  cs: 'C#', rb: 'Ruby', php: 'PHP', swift: 'Swift', scala: 'Scala',
  sh: 'Shell', bash: 'Shell', zsh: 'Shell', fish: 'Shell', ps1: 'Shell', bat: 'Shell', cmd: 'Shell',
  yml: 'YAML', yaml: 'YAML', toml: 'TOML', ini: 'INI', cfg: 'INI', conf: 'INI',
  xml: 'XML', svg: 'XML', sql: 'SQL', vue: 'Vue', svelte: 'Svelte',
  lua: 'Lua', dart: 'Dart', r: 'R', pl: 'Perl', ex: 'Elixir', exs: 'Elixir',
  erl: 'Erlang', hs: 'Haskell', clj: 'Clojure', groovy: 'Groovy', gradle: 'Groovy',
  proto: 'Protocol Buffers', graphql: 'GraphQL', gql: 'GraphQL',
  txt: 'Other', lock: 'Other', map: 'Other', pdf: 'Other', png: 'Other', jpg: 'Other',
  jpeg: 'Other', gif: 'Other', webp: 'Other', ico: 'Other', woff: 'Other', woff2: 'Other',
  ttf: 'Other', otf: 'Other', mp4: 'Other', zip: 'Other', gz: 'Other',
};

const SPECIAL_FILENAMES = {
  dockerfile: 'Dockerfile', makefile: 'Makefile', 'cmakelists.txt': 'CMake',
  '.gitignore': 'Git Ignore', '.gitattributes': 'Git Ignore',
  '.eslintrc': 'JSON', '.prettierrc': 'JSON', '.babelrc': 'JSON',
};

function normalizePath(value) {
  return String(value || '').replace(/\\/g, '/');
}

function globToRegExp(pattern) {
  let source = '';
  for (let i = 0; i < pattern.length; i += 1) {
    const char = pattern[i];
    if (char === '*') {
      const doubleStar = pattern[i + 1] === '*';
      if (doubleStar) i += 1;
      source += doubleStar ? '.*' : '[^/]*';
    } else if (char === '?') {
      source += '[^/]';
    } else {
      source += char.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${source}$`);
}

/**
 * Build a predicate for `--exclude` globs. A pattern without a slash matches
 * any path segment at any depth, so `node_modules` also skips everything below
 * it; a pattern with a slash is matched against the whole repo-relative path.
 */
function createExcluder(patterns) {
  const matchers = (patterns || [])
    .map((pattern) => String(pattern || '').trim())
    .filter(Boolean)
    .map((pattern) => ({ regex: globToRegExp(pattern), anyDepth: !pattern.includes('/') }));
  if (!matchers.length) return () => false;
  return (filePath) => {
    const normalized = normalizePath(filePath);
    const segments = normalized.split('/');
    return matchers.some(({ regex, anyDepth }) => (
      regex.test(normalized) || (anyDepth && segments.some((segment) => regex.test(segment)))
    ));
  };
}

function positiveInteger(value, fallback) {
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function colorFor(language) {
  return LANGUAGE_STYLES[language] || '#94a3b8';
}

function languageFor(filePath) {
  const normalized = normalizePath(filePath);
  const base = path.posix.basename(normalized).toLowerCase();
  if (SPECIAL_FILENAMES[base]) return SPECIAL_FILENAMES[base];
  if (base.startsWith('dockerfile.')) return 'Dockerfile';
  const dot = base.lastIndexOf('.');
  const extension = dot > 0 ? base.slice(dot + 1) : '';
  return EXTENSION_LANGUAGE[extension] || (extension ? 'Other' : 'Other');
}

function countLines(buffer) {
  if (!buffer || buffer.length === 0) return 0;
  const limit = Math.min(buffer.length, 25000);
  const sample = buffer.subarray(0, limit);
  for (let i = 0; i < sample.length; i += 1) {
    if (sample[i] === 0) return 0; // binary, do not count pseudo-lines
  }
  const text = buffer.toString('utf8');
  const parts = text.split(/\r\n|\n|\r/);
  if (parts.length && parts[parts.length - 1] === '') parts.pop();
  return parts.length;
}

function initialsFor(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function monthKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 7);
}

function buildTimeline(dates) {
  const counts = new Map();
  let latest = '';
  for (const date of dates || []) {
    const key = monthKey(date);
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
    if (key > latest) latest = key;
  }
  const endKey = latest || new Date().toISOString().slice(0, 7);
  const [year, month] = endKey.split('-').map(Number);
  const months = [];
  const total = 18;
  for (let offset = total - 1; offset >= 0; offset -= 1) {
    const key = new Date(Date.UTC(year, month - 1 - offset, 1)).toISOString().slice(0, 7);
    const label = new Date(`${key}-01T00:00:00Z`).toLocaleString('en-US', {
      month: 'short', year: 'numeric', timeZone: 'UTC',
    });
    months.push({ month: key, label, commits: counts.get(key) || 0 });
  }
  return months;
}

function parseManifestFile(filePath) {
  try {
    const stats = fs.statSync(filePath);
    if (!stats.isFile() || stats.size > MAX_MANIFEST_BYTES) return '';
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    return '';
  }
}

function cleanVersion(value) {
  return String(value || '').trim().replace(/^["']|["']$/g, '');
}

function parseRequirements(text) {
  const items = [];
  for (const rawLine of String(text).split(/\r?\n/)) {
    let line = rawLine.split('#')[0].trim();
    if (!line || /^(-r|-e|--)/.test(line) || /^https?:/i.test(line)) continue;
    line = line.split(';')[0].trim();
    const match = line.match(/^([A-Za-z0-9_.-]+)(?:\[[^\]]*\])?\s*([^\s].*)?$/);
    if (!match) continue;
    items.push({ name: match[1], version: (match[2] || '').trim() || '*' });
  }
  return items;
}

function parsePackageJson(text) {
  const items = [];
  try {
    const data = JSON.parse(text);
    for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      const block = data && data[section];
      if (!block || typeof block !== 'object') continue;
      for (const [name, version] of Object.entries(block)) {
        items.push({ name, version: String(version), scope: section === 'devDependencies' ? 'dev' : 'runtime' });
      }
    }
  } catch (error) {
    // A broken manifest is not a fatal analysis error.
  }
  return items;
}

function parseCargo(text) {
  const items = [];
  let inDependencies = false;
  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('[')) {
      inDependencies = /^\[(dev-|build-)?dependencies(\.|\])/.test(line);
      continue;
    }
    if (!inDependencies || !line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Za-z0-9_-]+)\s*=\s*(.+)$/);
    if (!match) continue;
    const value = match[2].trim();
    const inline = value.match(/version\s*=\s*["']([^"']+)["']/);
    items.push({ name: match[1].replace(/^"|"$/g, ''), version: inline ? inline[1] : cleanVersion(value) });
  }
  return items;
}

function parseGoMod(text) {
  const items = [];
  let inBlock = false;
  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('//')) continue;
    if (line === 'require (') { inBlock = true; continue; }
    if (inBlock && line === ')') { inBlock = false; continue; }
    if (inBlock) {
      const parts = line.split(/\s+/);
      if (parts.length >= 2) items.push({ name: parts[0], version: parts[1] });
    } else if (line.startsWith('require ')) {
      const parts = line.slice(8).trim().split(/\s+/);
      if (parts.length >= 2) items.push({ name: parts[0], version: parts[1] });
    }
  }
  return items;
}

function parsePyproject(text) {
  const items = [];
  let section = '';
  let inArray = false;
  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('[')) {
      section = line;
      inArray = false;
      continue;
    }
    if (!line || line.startsWith('#')) continue;
    if (inArray) {
      const spec = line.replace(/,$/, '').trim().replace(/^["']|["']$/g, '');
      const match = spec.match(/^([A-Za-z0-9_.-]+)(?:\[[^\]]*\])?\s*([^\s].*)?$/);
      if (match) items.push({ name: match[1], version: (match[2] || '*').trim() });
      if (line.includes(']')) inArray = false;
      continue;
    }
    if (/^dependencies\s*=\s*\[/.test(line)) {
      inArray = !line.includes(']');
      const inline = line.match(/\[(.*)\]/);
      if (inline && inline[1].trim()) {
        for (const spec of inline[1].split(',')) {
          const match = spec.trim().replace(/^["']|["']$/g, '')
            .match(/^([A-Za-z0-9_.-]+)(?:\[[^\]]*\])?\s*([^\s].*)?$/);
          if (match) items.push({ name: match[1], version: (match[2] || '*').trim() });
        }
      }
      continue;
    }
    const inPoetry = /^\[tool\.poetry\.(group\.[^.]+\.)?dependencies/.test(section);
    const inOptional = /^\[project\.optional-dependencies/.test(section);
    if (inPoetry || inOptional) {
      const match = line.match(/^([A-Za-z0-9_.-]+)\s*=\s*(.+)$/);
      if (!match) continue;
      const value = match[2].trim();
      const table = value.match(/version\s*=\s*["']([^"']+)["']/);
      items.push({ name: match[1], version: table ? table[1] : cleanVersion(value) });
    }
  }
  return items;
}

function collectDependencies(repoPath) {
  const manifests = [
    { file: 'package.json', ecosystem: 'npm', parse: parsePackageJson },
    { file: 'requirements.txt', ecosystem: 'PyPI', parse: parseRequirements },
    { file: 'Cargo.toml', ecosystem: 'crates.io', parse: parseCargo },
    { file: 'go.mod', ecosystem: 'Go modules', parse: parseGoMod },
    { file: 'pyproject.toml', ecosystem: 'Python', parse: parsePyproject },
  ];
  const groups = [];
  for (const manifest of manifests) {
    const text = parseManifestFile(path.join(repoPath, manifest.file));
    if (!text) continue;
    const items = manifest.parse(text);
    if (!items.length) continue;
    const seen = new Set();
    const unique = items.filter((item) => {
      const key = `${item.name}\u0000${item.version}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    unique.sort((a, b) => a.name.localeCompare(b.name));
    groups.push({ ecosystem: manifest.ecosystem, source: manifest.file, items: unique });
  }
  return groups;
}

/**
 * Analyze raw git data and the working tree.
 * Options: { since: days, maxFiles: n, exclude: [glob] }.
 */
function analyze(gitData = {}, opts = {}) {
  const data = gitData || {};
  const repoPath = data.repoPath ? path.resolve(data.repoPath) : process.cwd();
  const repoName = data.repoName || path.basename(repoPath) || repoPath;
  const sinceDays = positiveInteger(opts.since || (data.options && data.options.since), DEFAULT_SINCE_DAYS);
  const maxFiles = positiveInteger(opts.maxFiles || (data.options && data.options.maxFiles), DEFAULT_MAX_FILES);
  const isExcluded = createExcluder(opts.exclude || (data.options && data.options.exclude));

  const allTracked = (data.trackedFiles || [])
    .map(normalizePath)
    .filter((file) => file && !isExcluded(file))
    .sort();
  const selected = allTracked.slice(0, maxFiles);
  const selectedSet = new Set(selected);
  const fileMap = new Map();

  function ensureFile(normalized) {
    let entry = fileMap.get(normalized);
    if (!entry) {
      entry = {
        path: normalized,
        lines: 0,
        churn: 0,
        commits: 0,
        language: languageFor(normalized),
        binary: false,
        missing: !selectedSet.has(normalized),
      };
      fileMap.set(normalized, entry);
    }
    return entry;
  }

  for (const relative of selected) {
    const entry = ensureFile(relative);
    try {
      const buffer = fs.readFileSync(path.join(repoPath, relative));
      entry.lines = countLines(buffer);
      entry.binary = entry.lines === 0 && buffer.length > 0;
    } catch (error) {
      entry.missing = true;
    }
  }

  let totalChurn = 0;
  const authorMap = new Map();

  function ensureAuthor(key, name, email) {
    let author = authorMap.get(key);
    if (!author) {
      author = { name: name || 'Unknown', email: email || '', shortlogCount: 0, derivedCount: 0, files: new Set() };
      authorMap.set(key, author);
    }
    return author;
  }

  for (const commit of data.commits || []) {
    const key = commit.email || commit.author;
    const author = ensureAuthor(key, commit.author, commit.email);
    author.derivedCount += 1;
    for (const changed of commit.files || []) {
      const normalized = normalizePath(changed.path);
      if (!normalized || isExcluded(normalized)) continue;
      author.files.add(normalized);
      const entry = ensureFile(normalized);
      if (changed.binary) entry.binary = true;
      const changeSize = (changed.added || 0) + (changed.deleted || 0);
      entry.churn += changeSize;
      entry.commits += 1;
      totalChurn += changeSize;
    }
  }

  for (const author of data.shortlog || []) {
    const key = author.email || author.name;
    ensureAuthor(key, author.name, author.email).shortlogCount += author.count || 0;
  }

  const contributors = Array.from(authorMap.values())
    .map((author) => ({
      name: author.name || 'Unknown',
      email: author.email || '',
      commits: author.shortlogCount > 0 ? author.shortlogCount : author.derivedCount,
      initials: initialsFor(author.name),
      files: author.files.size,
    }))
    .filter((author) => author.commits > 0)
    .sort((a, b) => b.commits - a.commits || a.name.localeCompare(b.name))
    .slice(0, 20);

  const fileList = Array.from(fileMap.values())
    .map((entry) => ({
      path: entry.path,
      lines: entry.lines,
      churn: entry.churn,
      commits: entry.commits,
      language: entry.language,
      binary: entry.binary,
      missing: entry.missing,
      color: colorFor(entry.language),
    }))
    .filter((entry) => entry.lines > 0 || entry.churn > 0 || entry.binary || !entry.missing)
    .sort((a, b) => b.lines - a.lines || b.churn - a.churn || a.path.localeCompare(b.path));

  const languageBuckets = new Map();
  for (const file of fileList) {
    // Files absent from the working tree have no reliable current LOC.
    if (file.missing) continue;
    let bucket = languageBuckets.get(file.language);
    if (!bucket) {
      bucket = { name: file.language, files: 0, lines: 0, color: colorFor(file.language) };
      languageBuckets.set(file.language, bucket);
    }
    bucket.files += 1;
    bucket.lines += file.lines;
  }
  const totalLines = Array.from(languageBuckets.values()).reduce((sum, item) => sum + item.lines, 0);
  const languages = Array.from(languageBuckets.values())
    .map((item) => ({
      ...item,
      percent: totalLines > 0 ? Math.round((item.lines / totalLines) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.lines - a.lines || a.name.localeCompare(b.name));

  const cutoff = Date.now() - sinceDays * 24 * 60 * 60 * 1000;
  const hotspotMap = new Map();
  for (const commit of data.commits || []) {
    const timestamp = Date.parse(commit.date || '');
    if (!Number.isFinite(timestamp) || timestamp < cutoff) continue;
    for (const changed of commit.files || []) {
      const normalized = normalizePath(changed.path);
      if (!normalized || isExcluded(normalized)) continue;
      let hotspot = hotspotMap.get(normalized);
      if (!hotspot) {
        hotspot = { path: normalized, changes: 0, commits: 0, lines: 0, language: languageFor(normalized), missing: !selectedSet.has(normalized) };
        hotspotMap.set(normalized, hotspot);
      }
      hotspot.changes += (changed.added || 0) + (changed.deleted || 0) || 1;
      hotspot.commits += 1;
    }
  }
  const hotspots = Array.from(hotspotMap.values())
    .map((item) => ({ ...item, lines: (fileMap.get(item.path) || {}).lines || 0, color: colorFor(item.language) }))
    .sort((a, b) => b.changes - a.changes || b.commits - a.commits || a.path.localeCompare(b.path))
    .slice(0, 8);

  const dates = (data.allDates && data.allDates.length)
    ? data.allDates
    : (data.commits || []).map((commit) => commit.date).filter(Boolean);

  return {
    meta: {
      repoName,
      repoPath,
      generatedAt: data.generatedAt || new Date().toISOString(),
      sinceDays,
      maxFiles,
      truncated: allTracked.length > selected.length,
      totalTrackedFiles: allTracked.length,
    },
    summary: {
      commits: data.commitCount || (data.commits || []).length || 0,
      files: allTracked.length,
      analyzedFiles: selected.length,
      lines: totalLines,
      contributors: contributors.length,
      languages: languages.length,
      churn: totalChurn,
    },
    languages,
    files: fileList,
    contributors,
    timeline: buildTimeline(dates),
    hotspots,
    dependencies: collectDependencies(repoPath),
  };
}

module.exports = {
  analyze,
  languageFor,
  countLines,
  colorFor,
  buildTimeline,
  LANGUAGE_STYLES,
  EXTENSION_LANGUAGE,
};
