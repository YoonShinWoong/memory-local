'use strict';

// Render only the built-in demo. The real CLI config and user history stay untouched.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const base = path.join(__dirname, '..');
const check = process.argv.includes('--check');
function asset(relative, svg) {
  const file = path.join(base, 'assets', relative);
  if (check) {
    if (fs.readFileSync(file, 'utf8') !== svg) throw Error('Regenerate ' + relative + ' with npm run docs');
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, svg);
  }
}

function demo(lang) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-local-docs-'));
  const file = path.join(dir, 'example.txt');
  const fd = fs.openSync(file, 'wx');
  try {
    execFileSync(process.execPath, [path.join(base, 'memory-local.cjs'), 'demo'], {
      cwd: dir,
      env: { ...process.env, MEMORY_LOCAL_LANG: lang, HOME: dir, USERPROFILE: dir },
      stdio: ['ignore', fd, 'inherit'],
    });
    const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/).filter(Boolean);
    if (
      lines.length !== 6 ||
      !lines[1].includes('Claude Code') ||
      !lines[3].includes('Codex') ||
      lines[2].trim() !== lines[5].trim()
    )
      throw Error('The CLI demo output changed. Review the preview.');
    return lines;
  } finally {
    fs.closeSync(fd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const themes = {
  light: {
    ink: '#171717',
    inverse: '#ffffff',
    box: '#fcfcfc',
    line: '#dadada',
    soft: '#f0f0f0',
    muted: '#595959',
  },
  dark: {
    ink: '#f5f5f5',
    inverse: '#171717',
    box: '#171717',
    line: '#3e3e3e',
    soft: '#252525',
    muted: '#bcbcbc',
  },
};
const xml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function logo(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="550" height="100" viewBox="0 0 550 100" role="img" aria-label="memory local">
  <rect x="4" y="8" width="84" height="84" rx="24" fill="${t.ink}"/>
  <path d="M23 67V50a11.5 11.5 0 0 1 23 0v17-17a11.5 11.5 0 0 1 23 0v17" fill="none" stroke="${t.inverse}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="68" cy="26" r="4.5" fill="${t.inverse}"/>
  <text x="108" y="71" fill="${t.ink}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="71" font-weight="700" letter-spacing="-4">memory local</text>
</svg>
`;
}

function terminal(lines, t) {
  const [info, first, answer, next, source, last] = lines;
  const split = (s) => s.split(/\s+→\s+/).map(xml);
  const [claude, q] = split(first),
    [codex, follow] = split(next);
  const text = (x, y, s, fill = t.ink, size = 20, weight = 400) =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}">${s}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="450" viewBox="0 0 1100 450" role="img" aria-label="Memory Local demo">
  <title>Memory Local · Claude Code → Codex</title>
  <rect x="1" y="1" width="1098" height="448" rx="20" fill="${t.box}" stroke="${t.line}" stroke-width="2"/>
  <g font-family="SFMono-Regular,Consolas,Liberation Mono,DejaVu Sans Mono,Apple SD Gothic Neo,Noto Sans CJK KR,monospace">
    <g fill="${t.line}"><circle cx="29" cy="28" r="6"/><circle cx="50" cy="28" r="6"/><circle cx="71" cy="28" r="6"/></g>
    <g text-anchor="middle">${text(550, 34, 'memory-local  /  demo', t.muted, 17, 600)}</g>
    <path d="M1 55H1099" stroke="${t.line}"/>
    ${text(38, 101, '$ node memory-local.cjs demo', t.ink, 22, 700)}
    ${text(38, 135, xml(info), t.muted, 18)}
    ${text(38, 193, claude, t.ink, 20, 700)}
    ${text(193, 193, '→', t.muted)}
    ${text(232, 193, q)}
    ${text(232, 227, xml(answer.trim()), t.muted, 18)}
    ${text(38, 285, codex, t.ink, 20, 700)}
    ${text(193, 285, '→', t.muted)}
    ${text(232, 285, follow)}
    <rect x="28" y="314" width="1044" height="106" rx="10" fill="${t.soft}"/>
    ${text(51, 351, xml(source), t.muted, 17, 600)}
    ${text(51, 392, xml(last.trim()), t.ink, 20, 600)}
  </g>
</svg>
`;
}

for (const [name, t] of Object.entries(themes))
  asset(name === 'light' ? 'logo.svg' : 'logo-dark.svg', logo(t));
for (const lang of ['en', 'ko']) {
  const lines = demo(lang);
  for (const [name, t] of Object.entries(themes))
    asset('screenshots/demo-' + lang + '-' + name + '.svg', terminal(lines, t));
}
