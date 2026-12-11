'use strict';

/**
 * GitScope SVG poster renderer. Returns a 1200x630 standalone SVG string.
 * All dynamic text is XML-escaped; the footer links back to the project,
 * creating an organic backlink when a poster is shared.
 */

const WIDTH = 1200;
const HEIGHT = 630;
const FOOTER_URL = 'https://github.com/Feynman-13/gitscope';
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function escapeXml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(value, max) {
  const text = String(value === undefined || value === null ? '' : value);
  return text.length > max ? `${text.slice(0, Math.max(0, max - 1))}…` : text;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString('en-US');
}

function text(x, y, value, options = {}) {
  const attrs = [
    `x="${x}"`,
    `y="${y}"`,
    `fill="${options.fill || '#f4f6ff'}"`,
    `font-family="${FONT}"`,
    `font-size="${options.size || 20}"`,
    `font-weight="${options.weight || 400}"`,
  ];
  if (options.opacity !== undefined) attrs.push(`opacity="${options.opacity}"`);
  if (options.anchor) attrs.push(`text-anchor="${options.anchor}"`);
  if (options.spacing) attrs.push(`letter-spacing="${options.spacing}"`);
  return `<text ${attrs.join(' ')}>${escapeXml(value)}</text>`;
}

function statBlock(x, value, label, accent) {
  return [
    `<rect x="${x}" y="330" width="248" height="112" rx="20" fill="#ffffff" fill-opacity="0.055" stroke="#ffffff" stroke-opacity="0.10"/>`,
    `<rect x="${x}" y="330" width="4" height="112" rx="2" fill="${accent}"/>`,
    text(x + 24, 388, formatNumber(value), { size: 42, weight: 750 }),
    text(x + 24, 418, label, { size: 14, fill: '#aeb9e8', spacing: 2 }),
  ].join('\n');
}

function renderPoster(report, opts = {}) {
  const data = report || {};
  const meta = data.meta || {};
  const summary = data.summary || {};
  const languages = Array.isArray(data.languages) ? data.languages.slice(0, 6) : [];
  const repoName = truncate(meta.repoName || 'Repository', 42);
  const repoPath = truncate(meta.repoPath || '', 68);
  const totalLanguageLines = languages.reduce((sum, lang) => sum + (lang.lines || 0), 0);

  let offset = 80;
  const segments = [];
  const legend = [];
  for (const language of languages) {
    const share = totalLanguageLines > 0 ? (language.lines || 0) / totalLanguageLines : 0;
    const width = Math.max(share * 900, share > 0 ? 3 : 0);
    if (width > 0) {
      segments.push(
        `<rect x="${offset.toFixed(1)}" y="498" width="${width.toFixed(1)}" height="14" rx="7" fill="${escapeXml(language.color || '#8b83ff')}"/>`
      );
      offset += width;
    }
    legend.push(
      `<circle cx="88" cy="${548 + legend.length * 26}" r="5" fill="${escapeXml(language.color || '#8b83ff')}"/>` +
      text(104, 553 + legend.length * 26, truncate(language.name, 26), { size: 14, fill: '#c9d2f5' }) +
      text(576, 553 + legend.length * 26, `${language.percent || 0}%`, { size: 14, fill: '#8d9ac8', anchor: 'end' })
    );
    if (legend.length >= 3) break;
  }
  if (!segments.length) {
    segments.push('<rect x="80" y="498" width="900" height="14" rx="7" fill="#8b83ff" fill-opacity="0.35"/>');
    legend.push(text(88, 553, 'No code files yet', { size: 14, fill: '#c9d2f5' }));
  }

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="GitScope summary poster for ${escapeXml(repoName)}">`);
  parts.push('<defs>');
  parts.push('<linearGradient id="gs-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#080d20"/><stop offset="52%" stop-color="#131a45"/><stop offset="100%" stop-color="#0a1c36"/></linearGradient>');
  parts.push('<radialGradient id="gs-glow-a"><stop offset="0%" stop-color="#8b83ff" stop-opacity="0.46"/><stop offset="100%" stop-color="#8b83ff" stop-opacity="0"/></radialGradient>');
  parts.push('<radialGradient id="gs-glow-b"><stop offset="0%" stop-color="#37e0d0" stop-opacity="0.34"/><stop offset="100%" stop-color="#37e0d0" stop-opacity="0"/></radialGradient>');
  parts.push('<linearGradient id="gs-accent" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8b83ff"/><stop offset="100%" stop-color="#37e0d0"/></linearGradient>');
  parts.push('</defs>');
  parts.push(`<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#gs-bg)"/>`);
  parts.push('<circle cx="160" cy="60" r="340" fill="url(#gs-glow-a)"/>');
  parts.push('<circle cx="1090" cy="570" r="330" fill="url(#gs-glow-b)"/>');
  parts.push('<g opacity="0.07" stroke="#c9d2ff" stroke-width="1">');
  for (let x = 60; x <= 1140; x += 60) parts.push(`<line x1="${x}" y1="0" x2="${x}" y2="${HEIGHT}"/>`);
  for (let y = 60; y <= 600; y += 60) parts.push(`<line x1="0" y1="${y}" x2="${WIDTH}" y2="${y}"/>`);
  parts.push('</g>');

  parts.push('<rect x="80" y="64" width="216" height="34" rx="17" fill="#8b83ff" fill-opacity="0.16" stroke="#b9b2ff" stroke-opacity="0.32"/>');
  parts.push('<circle cx="101" cy="81" r="5" fill="#37e0d0"/>');
  parts.push(text(116, 86, 'GITSCOPE  /  REPO MAP', { size: 13, weight: 700, fill: '#cfc9ff', spacing: 1.4 }));
  parts.push('<rect x="80" y="122" width="54" height="54" rx="16" fill="url(#gs-accent)"/>');
  parts.push(text(107, 158, 'G', { size: 28, weight: 800, anchor: 'middle', fill: '#ffffff' }));
  parts.push(text(152, 168, repoName, { size: 54, weight: 780 }));
  parts.push(text(80, 214, repoPath, { size: 17, fill: '#9da9d4' }));
  parts.push(text(80, 258, 'See your codebase at a glance.', { size: 20, fill: '#cfd7f7' }));
  parts.push('<rect x="80" y="280" width="1040" height="2" rx="1" fill="url(#gs-accent)" opacity="0.55"/>');

  parts.push(statBlock(80, summary.commits, 'COMMITS', '#8b83ff'));
  parts.push(statBlock(344, summary.files, 'FILES', '#b06bff'));
  parts.push(statBlock(608, summary.lines, 'LINES OF CODE', '#37e0d0'));
  parts.push(statBlock(872, summary.contributors, 'CONTRIBUTORS', '#e7c628'));

  parts.push(text(80, 478, 'LANGUAGE MIX', { size: 14, weight: 700, fill: '#aeb9e8', spacing: 2 }));
  parts.push('<rect x="80" y="498" width="900" height="14" rx="7" fill="#ffffff" fill-opacity="0.07"/>');
  parts.push(...segments);
  parts.push(...legend);

  parts.push('<rect x="0" y="586" width="1200" height="44" fill="#080c1c" fill-opacity="0.55"/>');
  parts.push('<a href="' + FOOTER_URL + '">');
  parts.push(text(80, 614, 'Made with GitScope  ·  github.com/Feynman-13/gitscope', { size: 14, fill: '#aeb9e8' }));
  parts.push('</a>');
  parts.push(text(1120, 614, 'ZERO DEPENDENCIES', { size: 12, fill: '#6f7cab', anchor: 'end', spacing: 1.5 }));
  parts.push('</svg>');

  if (opts && opts.pretty === false) return parts.join('');
  return parts.join('\n');
}

module.exports = { renderPoster, escapeXml, truncate, WIDTH, HEIGHT, FOOTER_URL };
