'use strict';

/**
 * GitScope HTML renderer.
 * Produces one completely self-contained document: no CDN, no external fonts,
 * no network requests. Report data is embedded as JSON with `<` escaped so a
 * commit message containing </script> can never break out of the data island.
 */

const DATA_ELEMENT_ID = 'gitscope-data';

function escapeHtml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function embedJson(data) {
  // Build the backslash at runtime: writing '\\u003c' in source is easy to
  // mis-escape when generated, so keep the literal unambiguous.
  const slash = String.fromCharCode(92);
  return JSON.stringify(data, null, 2)
    .replace(/</g, slash + 'u003c')
    .replace(/\u2028/g, slash + 'u2028')
    .replace(/\u2029/g, slash + 'u2029');
}

const STYLES = `
:root {
  color-scheme: light;
  --bg: #f4f6fc; --bg-2: #ebeffb;
  --surface: rgba(255,255,255,.9); --surface-2: rgba(244,247,255,.78);
  --text: #18203b; --muted: #63708f; --faint: #93a0bd;
  --border: rgba(94,112,164,.16); --border-strong: rgba(94,112,164,.28);
  --accent: #5b54e8; --accent-2: #8b5cf6; --accent-3: #14b8c6;
  --shadow: 0 18px 50px -28px rgba(40,49,100,.42);
  --chip: rgba(91,84,232,.09); --grid: rgba(91,84,232,.055);
  --good: #0f9d76;
}
html[data-theme="dark"] {
  color-scheme: dark;
  --bg: #080c1c; --bg-2: #0d1330;
  --surface: rgba(20,27,56,.82); --surface-2: rgba(13,19,45,.72);
  --text: #eef1ff; --muted: #9ba8cb; --faint: #6b789c;
  --border: rgba(150,168,230,.14); --border-strong: rgba(150,168,230,.26);
  --accent: #8b83ff; --accent-2: #b06bff; --accent-3: #37e0d0;
  --shadow: 0 22px 60px -30px rgba(0,0,0,.85);
  --chip: rgba(139,131,255,.13); --grid: rgba(139,131,255,.05);
  --good: #4fd6a8;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0; min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif;
  color: var(--text);
  background:
    radial-gradient(1100px 600px at 12% -8%, rgba(91,84,232,.22), transparent 62%),
    radial-gradient(900px 520px at 92% 4%, rgba(20,184,198,.16), transparent 60%),
    linear-gradient(175deg, var(--bg), var(--bg-2));
  -webkit-font-smoothing: antialiased;
  line-height: 1.5;
}
body::before {
  content: ""; position: fixed; inset: 0; pointer-events: none; z-index: -1;
  background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 44px 44px; mask-image: linear-gradient(to bottom, #000, transparent 75%);
}
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
button, input { font: inherit; color: inherit; }
:focus-visible { outline: 3px solid var(--accent-3); outline-offset: 3px; border-radius: 8px; }
.shell { width: min(1180px, calc(100% - 40px)); margin: 0 auto; padding: 28px 0 60px; }
.topbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 38px; }
.brand { display: flex; align-items: center; gap: 11px; font-weight: 800; letter-spacing: -.03em; font-size: 18px; }
.brand-mark {
  width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center;
  background: linear-gradient(140deg, var(--accent), var(--accent-2) 60%, var(--accent-3));
  color: #fff; font-size: 17px; box-shadow: 0 10px 26px -12px var(--accent);
}
.brand span { background: linear-gradient(92deg, var(--accent), var(--accent-3)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.theme-toggle {
  border: 1px solid var(--border-strong); background: var(--surface); cursor: pointer;
  border-radius: 999px; padding: 9px 16px; font-size: 13px; font-weight: 650;
  display: inline-flex; align-items: center; gap: 8px; backdrop-filter: blur(10px);
  transition: transform .18s ease, border-color .18s ease;
}
.theme-toggle:hover { transform: translateY(-2px); border-color: var(--accent); }
.hero { position: relative; overflow: hidden; padding: 40px clamp(22px, 4vw, 48px); border-radius: 28px; border: 1px solid var(--border); background: linear-gradient(135deg, var(--surface), var(--surface-2)); box-shadow: var(--shadow); }
.hero::after { content: ""; position: absolute; width: 380px; height: 380px; right: -120px; top: -190px; border-radius: 50%; background: radial-gradient(circle, rgba(139,131,255,.28), transparent 68%); pointer-events: none; }
.eyebrow { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px; border-radius: 999px; background: var(--chip); color: var(--accent); font-size: 11px; font-weight: 800; letter-spacing: .13em; text-transform: uppercase; }
.eyebrow .pulse { width: 7px; height: 7px; border-radius: 50%; background: var(--accent-3); box-shadow: 0 0 0 4px rgba(55,224,208,.16); }
.hero h1 { margin: 18px 0 8px; font-size: clamp(32px, 5.6vw, 58px); line-height: 1.06; letter-spacing: -.045em; word-break: break-word; background: linear-gradient(100deg, var(--text) 20%, var(--accent) 78%, var(--accent-3)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.hero .path { color: var(--muted); font-size: 14px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; word-break: break-all; }
.hero .meta-line { margin-top: 20px; display: flex; flex-wrap: wrap; gap: 10px 22px; color: var(--muted); font-size: 13px; }
.hero .meta-line b { color: var(--text); font-weight: 650; }
section.block { margin-top: 30px; }
.block-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; margin: 0 4px 16px; flex-wrap: wrap; }
.block-head h2 { margin: 0; font-size: 20px; letter-spacing: -.025em; }
.block-head p { margin: 4px 0 0; color: var(--muted); font-size: 13px; }
.card { border: 1px solid var(--border); border-radius: 22px; background: linear-gradient(155deg, var(--surface), var(--surface-2)); box-shadow: var(--shadow); padding: 24px; backdrop-filter: blur(14px); }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(168px, 1fr)); gap: 16px; }
.stat { position: relative; overflow: hidden; }
.stat .ico { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: var(--chip); color: var(--accent); font-size: 18px; margin-bottom: 14px; }
.stat .value { font-size: clamp(26px, 3.4vw, 38px); font-weight: 800; letter-spacing: -.04em; line-height: 1.1; }
.stat .label { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: .1em; margin-top: 7px; font-weight: 650; }
.stat::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: linear-gradient(90deg, var(--accent), var(--accent-2), var(--accent-3)); transform: scaleX(0); transform-origin: left; transition: transform .8s cubic-bezier(.2,.75,.25,1) .15s; }
.ready .stat::after { transform: scaleX(1); }
.split { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 18px; }
@media (max-width: 860px) { .split { grid-template-columns: 1fr; } }
.lang-row { margin-bottom: 17px; }
.lang-row:last-child { margin-bottom: 0; }
.lang-head { display: flex; align-items: center; gap: 9px; font-size: 13px; margin-bottom: 7px; }
.lang-dot { width: 9px; height: 9px; border-radius: 3px; flex: none; }
.lang-name { font-weight: 650; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lang-detail { color: var(--faint); font-size: 12px; font-variant-numeric: tabular-nums; }
.lang-track { height: 9px; border-radius: 999px; background: var(--chip); overflow: hidden; }
.lang-fill { height: 100%; width: 0; border-radius: 999px; transition: width 1s cubic-bezier(.2,.75,.25,1); }
.timeline-wrap { min-height: 250px; }
.timeline-wrap svg { display: block; width: 100%; height: auto; overflow: visible; }
.timeline-axis { fill: var(--faint); font-size: 11px; }
.timeline-grid { stroke: var(--border); stroke-width: 1; }
.search-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
.search-bar input { flex: 1; min-width: 0; border: 1px solid var(--border-strong); background: var(--surface-2); border-radius: 12px; padding: 11px 14px; font-size: 14px; }
.search-bar input::placeholder { color: var(--faint); }
.search-count { color: var(--muted); font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; }
#treemap { position: relative; width: 100%; height: 430px; border-radius: 16px; overflow: hidden; background: var(--surface-2); border: 1px solid var(--border); }
.tm-cell { position: absolute; overflow: hidden; border: 2px solid var(--bg-2); border-radius: 9px; cursor: default; transition: opacity .25s ease, transform .2s ease, filter .25s ease; display: flex; align-items: flex-end; padding: 7px 8px; }
.tm-cell:hover, .tm-cell:focus-visible { transform: scale(1.012); z-index: 4; filter: saturate(1.2); box-shadow: 0 8px 26px -10px rgba(0,0,0,.6); }
.tm-cell.is-filtered { opacity: .13; filter: grayscale(1); }
.tm-label { color: #fff; font-size: 11px; font-weight: 700; text-shadow: 0 1px 5px rgba(0,0,0,.55); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.file-table { margin-top: 16px; display: grid; gap: 6px; max-height: 260px; overflow-y: auto; padding-right: 5px; }
.file-row { display: grid; grid-template-columns: minmax(0,1fr) 76px 68px; gap: 10px; align-items: center; padding: 7px 10px; border-radius: 9px; background: var(--surface-2); font-size: 12px; }
.file-row.is-filtered { display: none; }
.file-path { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--muted); }
.file-num { text-align: right; font-variant-numeric: tabular-nums; color: var(--muted); }
.file-swatch { display: inline-block; width: 7px; height: 7px; border-radius: 2px; margin-right: 7px; }
.contrib-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
.contrib { display: flex; align-items: center; gap: 13px; padding: 13px; border-radius: 15px; background: var(--surface-2); border: 1px solid var(--border); }
.avatar { flex: none; width: 42px; height: 42px; border-radius: 13px; display: grid; place-items: center; color: #fff; font-size: 13px; font-weight: 800; background: linear-gradient(140deg, var(--accent), var(--accent-2)); box-shadow: 0 8px 20px -12px var(--accent); }
.contrib-info { min-width: 0; }
.contrib-name { font-size: 13px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.contrib-sub { color: var(--muted); font-size: 11px; }
.hot-list { display: grid; gap: 9px; }
.hot-row { display: grid; grid-template-columns: 26px minmax(0,1fr) 78px; gap: 12px; align-items: center; font-size: 13px; }
.hot-rank { color: var(--faint); font-variant-numeric: tabular-nums; font-weight: 700; }
.hot-path { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.hot-bar { height: 6px; border-radius: 999px; background: var(--chip); margin-top: 6px; overflow: hidden; }
.hot-bar span { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent-2), var(--accent-3)); }
.hot-num { text-align: right; color: var(--muted); font-variant-numeric: tabular-nums; }
.dep-group { margin-bottom: 18px; }
.dep-group:last-child { margin-bottom: 0; }
.dep-title { display: flex; align-items: center; gap: 8px; font-size: 12px; text-transform: uppercase; letter-spacing: .1em; color: var(--muted); font-weight: 750; margin-bottom: 10px; }
.dep-title small { text-transform: none; letter-spacing: 0; color: var(--faint); font-weight: 500; }
.dep-chips { display: flex; flex-wrap: wrap; gap: 7px; }
.dep-chip { border: 1px solid var(--border); background: var(--surface-2); border-radius: 9px; padding: 6px 10px; font-size: 12px; }
.dep-chip code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--text); }
.dep-chip em { color: var(--faint); font-style: normal; margin-left: 6px; }
.empty { color: var(--muted); font-size: 13px; padding: 22px; text-align: center; border: 1px dashed var(--border-strong); border-radius: 14px; }
#tooltip { position: fixed; z-index: 20; max-width: 320px; padding: 11px 13px; border-radius: 12px; background: rgba(9,13,32,.94); color: #f4f6ff; border: 1px solid rgba(180,190,255,.22); box-shadow: 0 18px 40px -18px #000; font-size: 12px; pointer-events: none; line-height: 1.55; }
#tooltip[hidden] { display: none; }
#tooltip strong { display: block; font-size: 12px; word-break: break-all; margin-bottom: 4px; }
#tooltip span { color: #b9c4ea; }
footer { margin-top: 42px; text-align: center; color: var(--muted); font-size: 12px; }
footer a { font-weight: 650; }
.footer-line { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: center; }
@media (max-width: 600px) {
  .shell { width: min(100% - 24px, 1180px); }
  .card { padding: 18px; }
  #treemap { height: 340px; }
  .hero { padding: 28px 20px; border-radius: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
@media print {
  body { color-scheme: light; }
  .topbar, .search-bar, .theme-toggle, footer { display: none; }
  .card { page-break-inside: avoid; box-shadow: none; border-color: var(--border-strong); background: var(--surface); }
  .stat::after { background: var(--good); }
  a { text-decoration: underline; }
}
`;

const MARKUP = `
<div class="shell">
  <header class="topbar">
    <div class="brand"><span class="brand-mark" aria-hidden="true">G</span><span>GitScope</span></div>
    <button id="theme-toggle" class="theme-toggle" type="button" aria-label="Toggle color theme" aria-pressed="false"><span id="theme-icon" aria-hidden="true"></span><span id="theme-label">Theme</span></button>
  </header>

  <main>
    <section class="hero" aria-labelledby="repo-title">
      <span class="eyebrow"><span class="pulse" aria-hidden="true"></span>Repository map</span>
      <h1 id="repo-title">__REPO_NAME__</h1>
      <div class="path">__REPO_PATH__</div>
      <div class="meta-line">
        <span>Generated <b>__GENERATED_AT__</b></span>
        <span>Hotspot window <b>__SINCE_DAYS__ days</b></span>
        <span>Analysis <b id="analysis-mode">current working tree</b></span>
      </div>
    </section>

    <section class="block" aria-labelledby="overview-title">
      <div class="block-head"><div><h2 id="overview-title">Overview</h2><p>Everything at a glance</p></div></div>
      <div id="stats" class="stats"></div>
    </section>

    <div class="split">
      <section class="block card" aria-labelledby="languages-title">
        <div class="block-head"><div><h2 id="languages-title">Languages</h2><p>Share of lines of code</p></div></div>
        <div id="languages"></div>
      </section>
      <section class="block card" aria-labelledby="timeline-title">
        <div class="block-head"><div><h2 id="timeline-title">Commit activity</h2><p>Last 18 months</p></div></div>
        <div id="timeline" class="timeline-wrap"></div>
      </section>
    </div>

    <section class="block card" aria-labelledby="treemap-title">
      <div class="block-head"><div><h2 id="treemap-title">File map</h2><p>Rectangle size = lines of code · color = language · hover or focus for details</p></div></div>
      <div class="search-bar">
        <input id="file-search" type="search" placeholder="Search files by path…" aria-label="Filter files by path" autocomplete="off">
        <span id="search-count" class="search-count" aria-live="polite"></span>
      </div>
      <div id="treemap" role="group" aria-label="Treemap of files sized by lines of code"></div>
      <div id="file-list" class="file-table" aria-label="File details"></div>
    </section>

    <div class="split">
      <section class="block card" aria-labelledby="contributors-title">
        <div class="block-head"><div><h2 id="contributors-title">Contributors</h2><p>Commits by author</p></div></div>
        <div id="contributors" class="contrib-grid"></div>
      </section>
      <section class="block card" aria-labelledby="hotspots-title">
        <div class="block-head"><div><h2 id="hotspots-title">Hotspots</h2><p>Most changed files in the selected window</p></div></div>
        <div id="hotspots" class="hot-list"></div>
      </section>
    </div>

    <section class="block card" aria-labelledby="dependencies-title">
      <div class="block-head"><div><h2 id="dependencies-title">Dependencies</h2><p>Hints read from manifests in the repository root</p></div></div>
      <div id="dependencies"></div>
    </section>
  </main>

  <footer>
    <div class="footer-line">Built with <a href="https://github.com/Feynman-13/gitscope" rel="noopener noreferrer">GitScope</a> · zero dependencies · one self-contained file</div>
  </footer>
</div>
<div id="tooltip" role="tooltip" aria-hidden="true" hidden></div>
`;

// String.raw keeps the inline script's own backslash escapes intact.
const APP_JS = String.raw`(function () {
  'use strict';

  function byId(id) { return document.getElementById(id); }
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }
  function fmt(value) { return Number(value || 0).toLocaleString('en-US'); }
  function basename(value) {
    var parts = String(value || '').split('/');
    return parts[parts.length - 1] || String(value || '');
  }
  function empty(host, message) {
    host.innerHTML = '';
    host.appendChild(make('p', 'empty', message));
  }

  var root = document.documentElement;
  var tooltip = byId('tooltip');
  var report;
  try {
    report = JSON.parse(byId('gitscope-data').textContent);
  } catch (error) {
    report = { summary: {}, languages: [], files: [], contributors: [], timeline: [], hotspots: [], dependencies: [], meta: {} };
  }
  var meta = report.meta || {};
  var summary = report.summary || {};
  var files = (report.files || []).filter(function (file) { return (file.lines || 0) > 0; });

  var savedTheme = null;
  try { savedTheme = localStorage.getItem('gitscope-theme'); } catch (error) { savedTheme = null; }
  function applyTheme(next) {
    root.setAttribute('data-theme', next);
    byId('theme-toggle').setAttribute('aria-pressed', next === 'light' ? 'true' : 'false');
    byId('theme-icon').textContent = next === 'light' ? '\u2600' : '\u263D';
    byId('theme-label').textContent = next === 'light' ? 'Light' : 'Dark';
  }
  applyTheme(savedTheme || root.getAttribute('data-theme') || 'dark');
  byId('theme-toggle').addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem('gitscope-theme', next); } catch (error) { /* private mode */ }
  });

  if (meta.truncated) {
    byId('analysis-mode').textContent = 'sampled: first ' + fmt(meta.maxFiles) + ' files';
  }

  var statDefs = [
    { icon: '\u25C6', label: 'Commits', value: fmt(summary.commits) },
    { icon: '\u25A6', label: 'Files tracked', value: fmt(summary.files) },
    { icon: '\u2261', label: 'Lines of code', value: fmt(summary.lines) },
    { icon: '\u263A', label: 'Contributors', value: fmt(summary.contributors) },
    { icon: '\u25C8', label: 'Languages', value: fmt(summary.languages) },
    { icon: '\u21BB', label: 'Lines changed', value: fmt(summary.churn) }
  ];
  var statsHost = byId('stats');
  statDefs.forEach(function (def) {
    var card = make('div', 'card stat');
    var icon = make('div', 'ico', def.icon);
    icon.setAttribute('aria-hidden', 'true');
    card.appendChild(icon);
    card.appendChild(make('div', 'value', def.value));
    card.appendChild(make('div', 'label', def.label));
    statsHost.appendChild(card);
  });

  var languages = report.languages || [];
  var languageHost = byId('languages');
  if (!languages.length) {
    empty(languageHost, 'No code files found yet.');
  } else {
    var maxLines = Math.max.apply(null, languages.map(function (lang) { return lang.lines || 0; })) || 1;
    languages.forEach(function (lang) {
      var color = lang.color || '#8b83ff';
      var row = make('div', 'lang-row');
      var head = make('div', 'lang-head');
      var dot = make('span', 'lang-dot');
      dot.style.background = color;
      dot.setAttribute('aria-hidden', 'true');
      head.appendChild(dot);
      head.appendChild(make('span', 'lang-name', lang.name));
      head.appendChild(make('span', 'lang-detail', fmt(lang.lines) + ' lines \u00B7 ' + lang.percent + '%'));
      row.appendChild(head);
      var track = make('div', 'lang-track');
      var fill = make('div', 'lang-fill');
      fill.style.background = 'linear-gradient(90deg,' + color + ',' + color + '99)';
      fill.setAttribute('data-width', Math.max(2, ((lang.lines || 0) / maxLines) * 100) + '%');
      fill.setAttribute('role', 'img');
      fill.setAttribute('aria-label', lang.name + ': ' + lang.percent + '% of lines');
      track.appendChild(fill);
      row.appendChild(track);
      languageHost.appendChild(row);
    });
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs) {
    var node = document.createElementNS(SVG_NS, name);
    if (attrs) Object.keys(attrs).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    return node;
  }
  var points = report.timeline || [];
  var timelineHost = byId('timeline');
  if (!points.length) {
    empty(timelineHost, 'No commits recorded yet.');
  } else {
    var svg = svgEl('svg', { viewBox: '0 0 1000 260', role: 'img', 'aria-label': 'Commit activity over the last 18 months' });
    var defs = svgEl('defs');
    var areaGradient = svgEl('linearGradient', { id: 'gs-area', x1: '0', y1: '0', x2: '0', y2: '1' });
    areaGradient.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#8b83ff', 'stop-opacity': '0.48' }));
    areaGradient.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#37e0d0', 'stop-opacity': '0.02' }));
    var barGradient = svgEl('linearGradient', { id: 'gs-bar', x1: '0', y1: '1', x2: '0', y2: '0' });
    barGradient.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#5b54e8', 'stop-opacity': '0.3' }));
    barGradient.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#37e0d0', 'stop-opacity': '0.85' }));
    defs.appendChild(areaGradient);
    defs.appendChild(barGradient);
    svg.appendChild(defs);

    var peak = Math.max.apply(null, points.map(function (point) { return point.commits || 0; })) || 1;
    var left = 16, right = 16, base = 212, top = 26, plotWidth = 1000 - left - right;
    var step = plotWidth / points.length;
    [0, 0.5, 1].forEach(function (fraction) {
      var y = base - (base - top) * fraction;
      svg.appendChild(svgEl('line', { x1: left, y1: y, x2: 1000 - right, y2: y, 'class': 'timeline-grid' }));
    });
    var coords = points.map(function (point, index) {
      return [left + index * step + step / 2, base - ((point.commits || 0) / peak) * (base - top)];
    });
    var pointsText = coords.map(function (coord) { return coord[0].toFixed(1) + ' ' + coord[1].toFixed(1); }).join(' L ');
    svg.appendChild(svgEl('path', {
      d: 'M ' + coords[0][0].toFixed(1) + ' ' + base + ' L ' + pointsText + ' L ' + coords[coords.length - 1][0].toFixed(1) + ' ' + base + ' Z',
      fill: 'url(#gs-area)'
    }));
    points.forEach(function (point, index) {
      var height = ((point.commits || 0) / peak) * (base - top);
      var rect = svgEl('rect', {
        x: left + index * step + step * 0.2,
        y: base - Math.max(height, 1),
        width: Math.max(step * 0.6, 2),
        height: Math.max(height, 1),
        rx: Math.min(4, step * 0.2),
        fill: 'url(#gs-bar)'
      });
      var title = svgEl('title');
      title.textContent = point.label + ': ' + point.commits + ' commits';
      rect.appendChild(title);
      svg.appendChild(rect);
      if (index % 3 === 0 || index === points.length - 1) {
        var label = svgEl('text', {
          x: left + index * step + step / 2, y: 244, 'text-anchor': 'middle', 'class': 'timeline-axis'
        });
        label.textContent = point.label.slice(0, 3) + ' ' + point.label.slice(-4);
        svg.appendChild(label);
      }
    });
    svg.appendChild(svgEl('path', {
      d: 'M ' + pointsText,
      fill: 'none', stroke: '#8b83ff', 'stroke-width': '2.5', 'stroke-linejoin': 'round', 'stroke-linecap': 'round'
    }));
    timelineHost.appendChild(svg);
  }

  function showTip(file, event, cell) {
    tooltip.innerHTML = '';
    tooltip.appendChild(make('strong', '', file.path));
    tooltip.appendChild(make('span', '', fmt(file.lines) + ' lines \u00B7 ' + fmt(file.commits) + ' commits'));
    tooltip.appendChild(document.createElement('br'));
    tooltip.appendChild(make('span', '', fmt(file.churn) + ' lines changed \u00B7 ' + (file.language || 'Other')));
    tooltip.hidden = false;
    tooltip.setAttribute('aria-hidden', 'false');
    if (event && event.clientX) {
      moveTip(event);
    } else if (cell) {
      var box = cell.getBoundingClientRect();
      tooltip.style.left = Math.max(8, Math.min(box.left + 12, window.innerWidth - 330)) + 'px';
      tooltip.style.top = Math.max(8, Math.min(box.top + 12, window.innerHeight - 110)) + 'px';
    }
  }
  function moveTip(event) {
    tooltip.style.left = Math.max(8, Math.min((event.clientX || 0) + 14, window.innerWidth - 330)) + 'px';
    tooltip.style.top = Math.max(8, Math.min((event.clientY || 0) + 16, window.innerHeight - 100)) + 'px';
  }
  function hideTip() {
    tooltip.hidden = true;
    tooltip.setAttribute('aria-hidden', 'true');
  }

  function layoutTreemap(items, x, y, width, height, output) {
    if (!items.length || width <= 0 || height <= 0) return;
    if (items.length === 1) {
      output.push({ item: items[0], x: x, y: y, w: width, h: height });
      return;
    }
    var total = 0;
    items.forEach(function (item) { total += item.area; });
    var half = total / 2;
    var accumulated = 0;
    var split = 0;
    while (split < items.length - 1 && accumulated + items[split].area < half) {
      accumulated += items[split].area;
      split += 1;
    }
    var ratio = total > 0 ? Math.min(0.95, Math.max(0.05, accumulated / total)) : 0.5;
    if (width >= height) {
      var firstWidth = width * ratio;
      layoutTreemap(items.slice(0, split + 1), x, y, firstWidth, height, output);
      layoutTreemap(items.slice(split + 1), x + firstWidth, y, width - firstWidth, height, output);
    } else {
      var firstHeight = height * ratio;
      layoutTreemap(items.slice(0, split + 1), x, y, width, firstHeight, output);
      layoutTreemap(items.slice(split + 1), x, y + firstHeight, width, height - firstHeight, output);
    }
  }

  var treeHost = byId('treemap');
  if (!files.length) {
    empty(treeHost, 'No files with content to map yet.');
  } else {
    var boxes = [];
    layoutTreemap(files.slice(0, 120).map(function (file) {
      return { data: file, area: Math.max(1, file.lines || 0) };
    }), 0, 0, 1000, 430, boxes);
    boxes.forEach(function (box) {
      var file = box.item ? box.item.data : box.data;
      var color = file.color || '#8b83ff';
      var cell = make('div', 'tm-cell');
      cell.style.left = (box.x / 1000 * 100) + '%';
      cell.style.top = (box.y / 430 * 100) + '%';
      cell.style.width = (box.w / 1000 * 100) + '%';
      cell.style.height = (box.h / 430 * 100) + '%';
      cell.style.background = 'linear-gradient(150deg,' + color + 'e8,' + color + '9c)';
      cell.setAttribute('tabindex', '0');
      cell.setAttribute('role', 'img');
      cell.setAttribute('aria-label', file.path + ', ' + fmt(file.lines) + ' lines, ' + fmt(file.commits) + ' commits, ' + fmt(file.churn) + ' lines changed');
      cell.setAttribute('data-search', String(file.path).toLowerCase());
      if (box.w > 54 && box.h > 24) cell.appendChild(make('span', 'tm-label', basename(file.path)));
      cell.addEventListener('mouseenter', function (event) { showTip(file, event, cell); });
      cell.addEventListener('mousemove', moveTip);
      cell.addEventListener('mouseleave', hideTip);
      cell.addEventListener('focus', function () { showTip(file, null, cell); });
      cell.addEventListener('blur', hideTip);
      treeHost.appendChild(cell);
    });
  }

  var listHost = byId('file-list');
  if (!files.length) {
    empty(listHost, 'Add a commit to see file details here.');
  } else {
    files.slice(0, 150).forEach(function (file) {
      var row = make('div', 'file-row');
      row.setAttribute('data-search', String(file.path).toLowerCase());
      var name = make('span', 'file-path');
      var swatch = make('i', 'file-swatch');
      swatch.style.background = file.color || '#8b83ff';
      swatch.setAttribute('aria-hidden', 'true');
      name.appendChild(swatch);
      name.appendChild(document.createTextNode(file.path));
      name.title = file.path;
      row.appendChild(name);
      row.appendChild(make('span', 'file-num', fmt(file.lines) + ' ln'));
      row.appendChild(make('span', 'file-num', fmt(file.commits) + ' cm'));
      listHost.appendChild(row);
    });
  }

  var contributors = report.contributors || [];
  var contributorHost = byId('contributors');
  var avatarColors = ['#5b54e8', '#8b5cf6', '#14b8c6', '#e7c628', '#ff7a59'];
  if (!contributors.length) {
    empty(contributorHost, 'No contributors recorded yet.');
  } else {
    contributors.slice(0, 8).forEach(function (person, index) {
      var card = make('div', 'contrib');
      var avatar = make('div', 'avatar', person.initials || '?');
      avatar.setAttribute('aria-hidden', 'true');
      avatar.style.background = 'linear-gradient(140deg,' + avatarColors[index % avatarColors.length] + ',' + avatarColors[(index + 2) % avatarColors.length] + ')';
      card.appendChild(avatar);
      var info = make('div', 'contrib-info');
      info.appendChild(make('div', 'contrib-name', person.name));
      info.appendChild(make('div', 'contrib-sub', fmt(person.commits) + ' commits \u00B7 ' + fmt(person.files) + ' files'));
      card.appendChild(info);
      card.setAttribute('title', person.email || person.name);
      contributorHost.appendChild(card);
    });
  }

  var hotspots = report.hotspots || [];
  var hotspotHost = byId('hotspots');
  if (!hotspots.length) {
    empty(hotspotHost, 'No changes in the selected ' + (meta.sinceDays || 90) + '-day window.');
  } else {
    var peakChanges = Math.max.apply(null, hotspots.map(function (item) { return item.changes || 0; })) || 1;
    hotspots.forEach(function (item, index) {
      var row = make('div', 'hot-row');
      row.appendChild(make('span', 'hot-rank', String(index + 1).padStart(2, '0')));
      var middle = make('div');
      var pathLabel = make('div', 'hot-path', item.path + (item.missing ? ' (deleted)' : ''));
      pathLabel.title = item.path;
      middle.appendChild(pathLabel);
      var bar = make('div', 'hot-bar');
      var fill = make('span');
      fill.style.width = Math.max(4, ((item.changes || 0) / peakChanges) * 100) + '%';
      bar.appendChild(fill);
      middle.appendChild(bar);
      row.appendChild(middle);
      row.appendChild(make('span', 'hot-num', fmt(item.changes) + ' chg'));
      hotspotHost.appendChild(row);
    });
  }

  var dependencies = report.dependencies || [];
  var dependencyHost = byId('dependencies');
  if (!dependencies.length) {
    empty(dependencyHost, 'No supported dependency manifests found in the repository root.');
  } else {
    dependencies.forEach(function (group) {
      var section = make('div', 'dep-group');
      var title = make('div', 'dep-title', group.ecosystem);
      title.appendChild(make('small', '', group.source));
      section.appendChild(title);
      var chips = make('div', 'dep-chips');
      (group.items || []).slice(0, 50).forEach(function (item) {
        var chip = make('span', 'dep-chip');
        chip.appendChild(make('code', '', item.name));
        if (item.version && item.version !== '*') chip.appendChild(make('em', '', item.version));
        chips.appendChild(chip);
      });
      section.appendChild(chips);
      dependencyHost.appendChild(section);
    });
  }

  var search = byId('file-search');
  function applySearch() {
    var query = search.value.trim().toLowerCase();
    var cells = document.querySelectorAll('.tm-cell');
    var rows = document.querySelectorAll('.file-row');
    var matches = 0;
    for (var i = 0; i < cells.length; i += 1) {
      var visible = !query || cells[i].getAttribute('data-search').indexOf(query) !== -1;
      cells[i].classList.toggle('is-filtered', !visible);
      if (visible) matches += 1;
    }
    for (var j = 0; j < rows.length; j += 1) {
      rows[j].classList.toggle('is-filtered', Boolean(query) && rows[j].getAttribute('data-search').indexOf(query) === -1);
    }
    byId('search-count').textContent = query
      ? matches + ' of ' + files.length + ' mapped files matched'
      : files.length + ' files mapped';
  }
  search.addEventListener('input', applySearch);
  applySearch();

  function reveal() {
    document.body.classList.add('ready');
    var fills = document.querySelectorAll('.lang-fill');
    for (var i = 0; i < fills.length; i += 1) {
      fills[i].style.width = fills[i].getAttribute('data-width');
    }
  }
  if (window.requestAnimationFrame) {
    window.requestAnimationFrame(function () { window.requestAnimationFrame(reveal); });
  } else {
    reveal();
  }
})();`;

function renderHtml(report, opts = {}) {
  const data = report || {};
  const meta = data.meta || {};
  const theme = opts.theme === 'light' || opts.theme === 'dark' ? opts.theme : 'dark';
  const generated = meta.generatedAt || new Date().toISOString();
  const markup = MARKUP
    .replace('__REPO_NAME__', escapeHtml(meta.repoName || 'Repository'))
    .replace('__REPO_PATH__', escapeHtml(meta.repoPath || ''))
    .replace('__GENERATED_AT__', escapeHtml(generated))
    .replace('__SINCE_DAYS__', escapeHtml(meta.sinceDays || 90));

  return '<!doctype html>\n'
    + '<html lang="en" data-theme="' + theme + '">\n'
    + '<head>\n'
    + '<meta charset="utf-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + '<meta name="color-scheme" content="dark light">\n'
    + '<title>' + escapeHtml(meta.repoName || 'Repository') + ' · GitScope</title>\n'
    + '<style>' + STYLES + '</style>\n'
    + '</head>\n<body>\n'
    + markup + '\n'
    + '<script type="application/json" id="' + DATA_ELEMENT_ID + '">' + embedJson(data) + '</script>\n'
    + '<script>' + APP_JS + '</script>\n'
    + '</body>\n</html>\n';
}

module.exports = { renderHtml, embedJson, escapeHtml, DATA_ELEMENT_ID };
