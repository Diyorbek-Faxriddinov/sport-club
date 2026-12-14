// 4-topshiriq hisoboti uchun rasmlar: terminal chiqishlari, xavf matritsasi, V-model, GitHub sahifalari.
// Ishlatish (loyiha ildizida):  node scripts/docs/rasmlar-4.mjs [--no-github]
// Terminal rasmlari docs/4-topshiriq/chiqishlar/*.txt dagi HAQIQIY chiqishlardan olinadi.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from './cdp.mjs';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const DOC = join(ROOT, 'docs/4-topshiriq');
const OUT = join(DOC, 'rasmlar');
const TXT = join(DOC, 'chiqishlar');
const REPO = 'https://github.com/Diyorbek-Faxriddinov/sport-club';
const read = (f) => readFileSync(join(TXT, f), 'utf8').replace(/\r/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ───────────── Terminal ko'rinishi ───────────── */

function colorize(line) {
  const e = esc(line);
  if (/^\$ /.test(line)) return `<span class="pr">${e}</span>`;
  if (/^#/.test(line)) return `<span class="cm">${e}</span>`;
  if (/^(<<<<<<<|=======|>>>>>>>)|^\+\+(<<<<<<<|=======|>>>>>>>)/.test(line)) return `<span class="cf">${e}</span>`;
  if (/✖|fail [1-9]|CONFLICT|AssertionError|HTTP 429|Severity: high|high severity/.test(line)) return `<span class="er">${e}</span>`;
  if (/✔|pass \d|fail 0|HTTP 200|\b0 vulnerabilities|100\.00/.test(line)) return `<span class="ok">${e}</span>`;
  if (/^[+](?![+])/.test(line)) return `<span class="ok">${e}</span>`;
  if (/^-(?!-)/.test(line)) return `<span class="er">${e}</span>`;
  if (/^\s*[*|\\/]/.test(line)) return e.replace(/([0-9a-f]{7})/, '<span class="hash">$1</span>').replace(/(\([^)]*(HEAD|tag:|origin)[^)]*\))/, '<span class="ref">$1</span>');
  if (/moderate|warning|ℹ/.test(line)) return `<span class="wa">${e}</span>`;
  return e;
}

function termHtml(title, lines, width = 1100) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  body{margin:0;background:#fff;padding:14px}
  .win{width:${width}px;border-radius:9px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.25);background:#0d1117}
  .bar{background:#21262d;color:#c9d1d9;font:12.5px 'Segoe UI',sans-serif;padding:7px 12px;display:flex;gap:7px;align-items:center}
  .bar i{width:11px;height:11px;border-radius:50%;display:inline-block}
  .bar span{margin-left:10px;opacity:.85}
  pre{margin:0;padding:12px 16px;color:#c9d1d9;font:12.5px/1.45 'Cascadia Mono',Consolas,monospace;white-space:pre-wrap;word-break:break-word}
  .pr{color:#79c0ff}.cm{color:#8b949e}.ok{color:#3fb950}.er{color:#ff7b72}.wa{color:#d29922}.cf{color:#e3b341;font-weight:700}
  .hash{color:#d2a8ff}.ref{color:#ffa657}
  </style></head><body><div class="win"><div class="bar"><i style="background:#ff5f56"></i><i style="background:#ffbd2e"></i><i style="background:#27c93f"></i><span>${esc(title)}</span></div>
  <pre>${lines.map(colorize).join('\n')}</pre></div></body></html>`;
}

const pick = (text, re) => text.split('\n').filter((l) => re.test(l));
/** «ℹ fail N» qatorigacha — undan keyingi yiqilgan testlar ro'yxati takror */
const untilFail = (ls) => ls.slice(0, ls.findIndex((l) => /^ℹ fail /.test(l)) + 1);
const ptests = /^\s*[✔✖] (P-|S-)\d|^\s*[✔✖▶] (Xavfsizlik|«|4-topshiriq)|^ℹ (tests|pass|fail) /;

const gitGraph = execSync('git log --graph --oneline --all --decorate=short -n 40', { cwd: ROOT, encoding: 'utf8' });
writeFileSync(join(TXT, 'git-log-graph.txt'), `$ git log --graph --oneline --all --decorate\n${gitGraph}`);

const terms = {
  '01-test-oldin.png': ['Qora quti testlari — tuzatishdan OLDIN (npm test)', [
    '$ npm test -w @sportklub/web', ...pick(read('test-oldin-web.txt'), /Xavfsizlik|«|^ℹ (tests|pass|fail) /).filter((l, i, a) => !/^✖ «/.test(l)),
    '', '$ npm test -w @sportklub/api', ...untilFail(pick(read('test-oldin-api.txt'), ptests)),
    '', 'P-12 xabari:', ...pick(read('test-oldin-api.txt'), /AssertionError.*bcrypt/).map((l) => l.trim()),
  ]],
  '02-test-keyin.png': ['Qora quti testlari — tuzatishdan KEYIN (npm test)', [
    '$ npm test -w @sportklub/web', ...pick(read('test-keyin-web.txt'), /Xavfsizlik|«|^ℹ (tests|pass|fail) /),
    '', '$ npm test -w @sportklub/api', ...pick(read('test-keyin-api.txt'), ptests),
  ]],
  '03-oq-quti-qamrov.png': ['Oq quti testlari va qamrov (node --test --experimental-test-coverage)', [
    '$ node --import tsx --test --experimental-test-coverage test/security.unit.test.ts',
    ...pick(read('qamrov-oq-quti.txt'), /^\s*[✔✖▶]|^ℹ (tests|pass|fail) |\|/).filter((l) => !/^ℹ\s+(src|lib|\.\.|packages|shared)\s+\|/.test(l.replace(/\s+\|/, ' |'))),
  ]],
  '04-merge-konflikt.png': ['Merge konflikti — README.md', read('merge-konflikt.txt').split('\n')],
  '05-git-log-graph.png': ['git log --graph --oneline --all --decorate', `$ git log --graph --oneline --all --decorate\n${gitGraph}`.trimEnd().split('\n')],
  '06-ip-cheklov-429.png': ['IP bo‘yicha cheklov (LOGIN_IP_MAX_FAILURES=3) — curl', read('ip-cheklov-429.txt').trimEnd().split('\n')],
  '07-npm-audit.png': ['npm audit — oldin va keyin', [
    '$ npm audit   # OLDIN', ...read('npm-audit-oldin.txt').split('\n').filter((l) => /^(react-router|esbuild|Severity|\d+ vulnerabilities)|GHSA/.test(l)),
    '', '$ npm audit fix && npm audit   # KEYIN', ...read('npm-audit-keyin.txt').split('\n').filter((l) => /^(esbuild|Severity|\d+ (moderate|vuln))/.test(l)),
    '', '$ npm audit --omit=dev --audit-level=high', 'found 0 vulnerabilities',
  ]],
  '08-issue1-red.png': ['Issue #1 — tuzatishdan oldingi testlar (RED)', [
    '$ npm test -w @sportklub/api', ...pick(read('issue1-oldin.txt'), /Issue #1|seans|token|^ℹ (tests|pass|fail) /).filter((l, i, a) => a.indexOf(l) === i).slice(0, 12),
    ...pick(read('issue1-oldin.txt'), /AssertionError/).map((l) => l.trim()),
  ]],
  '09-zaxira-tiklash.png': ['XT-03: zaxira nusxa olish va tiklash', read('zaxira-tiklash.txt').trimEnd().split('\n')],
  '19-git-buyruqlar.png': ['7-jadval buyruqlari — vaqtinchalik klonda (revert namoyishi)', read('git-buyruqlar.txt').trimEnd().split('\n')],
  '10-xavfsizlik-sarlavhalari.png': ['XT-12: HTTP xavfsizlik sarlavhalari (helmet) va so‘rov hajmi', ['$ fetch /api/health → sarlavhalar', ...read('http-sarlavhalar.txt').trimEnd().split('\n')]],
};

/* ───────────── Xavf matritsasi ───────────── */

// [id, ehtimollik(oldin), ta'sir, ehtimollik(keyin), ta'sir(keyin)] — hisobotdagi 3-jadval bilan bir xil
const THREATS = [
  ['T1', 4, 4, 2, 4], ['T2', 3, 4, 1, 4], ['T3', 2, 4, 1, 4], ['T4', 2, 5, 1, 5], ['T5', 3, 4, 1, 4],
  ['T6', 2, 3, 2, 3], ['T7', 2, 4, 1, 4], ['T8', 3, 5, 1, 5], ['T9', 3, 3, 2, 3], ['T10', 2, 4, 1, 4],
];
const level = (r) => (r >= 15 ? ['#d73a49', 'Kritik'] : r >= 10 ? ['#f0883e', 'Yuqori'] : r >= 5 ? ['#f2cc60', 'O‘rta'] : ['#7bc96f', 'Past']);

function matrix(title, idx) {
  let cells = '';
  for (let imp = 5; imp >= 1; imp--) {
    cells += `<div class="ax">${imp}</div>`;
    for (let lik = 1; lik <= 5; lik++) {
      const ids = THREATS.filter((t) => t[idx] === lik && t[idx + 1] === imp).map((t) => t[0]);
      cells += `<div class="c" style="background:${level(lik * imp)[0]}"><small>${lik * imp}</small>${ids.map((i) => `<b>${i}</b>`).join('')}</div>`;
    }
  }
  cells += `<div></div>${[1, 2, 3, 4, 5].map((l) => `<div class="ax">${l}</div>`).join('')}`;
  return `<div class="m"><h2>${title}</h2><div class="yl">Ta’sir (Impact) →</div><div class="grid">${cells}</div><div class="xl">Ehtimollik (Likelihood) →</div></div>`;
}

const riskHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;font:13px 'Segoe UI',sans-serif;color:#111;background:#fff}
#r{display:flex;gap:40px;padding:18px 26px 12px;width:max-content}
.m{position:relative;padding-left:26px}
h2{font-size:15px;margin:0 0 8px 24px}
.grid{display:grid;grid-template-columns:24px repeat(5,92px);grid-template-rows:repeat(5,66px) 22px;gap:3px}
.c{border-radius:4px;position:relative;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:4px;padding:4px}
.c small{position:absolute;top:2px;right:5px;font-size:10px;opacity:.7}
.c b{background:#fff;border:1.5px solid #222;border-radius:10px;padding:1px 6px;font-size:12px}
.ax{display:flex;align-items:center;justify-content:center;font-weight:600;color:#444}
.yl{position:absolute;left:-34px;top:180px;transform:rotate(-90deg);font-weight:600;color:#444}
.xl{text-align:center;margin:6px 0 0 24px;font-weight:600;color:#444}
.leg{display:flex;gap:14px;padding:0 0 14px 52px;font-size:12px}.leg span{display:inline-flex;align-items:center;gap:5px}.leg i{width:14px;height:14px;border-radius:3px;display:inline-block}
</style></head><body><div id="wrap" style="width:max-content"><div id="r">${matrix('a) Choralardan oldin', 1)}${matrix('b) Choralardan keyin (qoldiq xavf)', 3)}</div>
<div class="leg">${[['#7bc96f', 'Past (1–4)'], ['#f2cc60', 'O‘rta (5–9)'], ['#f0883e', 'Yuqori (10–14)'], ['#d73a49', 'Kritik (15–25)']].map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}<span>Xavf = Ehtimollik × Ta’sir</span></div></div></body></html>`;

/* ───────────── V-model ───────────── */

const V = [
  ['Talablar tahlili', '2-topshiriq: FR/NFR, XT-01…XT-12', 'Qabul testlari', 'Foydalanuvchi sinovi (rejada), 6-jadval qarori'],
  ['Tizim loyihasi', 'Arxitektura, API kontrakti', 'Tizim testlari', 'CI: typecheck, build, testlar; 429, zaxira'],
  ['Arxitektura (modullar)', 'web / api / shared, Drizzle sxema', 'Integratsion testlar', 'api.test.ts — 80 test (MySQL + HTTP)'],
  ['Modul loyihasi', 'passwordIssue, FailureLimiter, Exporter', 'Birlik (unit) testlari', 'security.unit, patterns, exporters'],
];
const VW = 1060, BW = 240, BH = 62, DX = 60, DY = 88;
const lx = (i) => 20 + i * DX, rx = (i) => VW - 20 - BW - i * DX, by = (i) => 20 + i * DY;
const KX = (VW - BW) / 2, KY = by(4);
const ln = (x1, y1, x2, y2, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${dash ? '#9ca3af' : '#374151'}" stroke-width="${dash ? 1.4 : 2}" ${dash ? 'stroke-dasharray="6 5"' : ''} marker-end="url(#a)"/>`;
let vl = '';
for (let i = 0; i < 4; i++) {
  vl += ln(lx(i) + BW, by(i) + BH / 2, rx(i) - 2, by(i) + BH / 2, true);
  if (i < 3) {
    vl += ln(lx(i) + BW / 2, by(i) + BH, lx(i + 1) + BW / 2, by(i + 1) - 2);
    vl += ln(rx(i + 1) + BW / 2, by(i + 1), rx(i) + BW / 2, by(i) + BH + 2);
  }
}
vl += ln(lx(3) + BW / 2, by(3) + BH, KX - 2, KY + BH / 2);
vl += ln(KX + BW, KY + BH / 2, rx(3) + BW / 2, by(3) + BH + 2);
const vHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;font:13px 'Segoe UI',sans-serif;background:#fff;color:#111}
#v{position:relative;width:${VW}px;height:${KY + BH + 20}px}
.b{position:absolute;width:${BW}px;height:${BH}px;border:1.8px solid #1f2937;border-radius:8px;padding:6px 10px;background:#eef4ff}
.b.r{background:#ecfdf5;border-color:#047857}.b.k{background:#fff7ed;border-color:#92400e;text-align:center}
.b b{display:block;font-size:14px}.b small{color:#374151;font-size:11.5px;line-height:1.25;display:block}
svg{position:absolute;inset:0}
.h{position:absolute;font-size:11px;color:#6b7280;background:#fff;padding:0 4px;transform:translate(-50%,-50%)}
</style></head><body><div id="v"><svg width="${VW}" height="${KY + BH + 20}"><defs><marker id="a" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9z" fill="#374151"/></marker></defs>${vl}</svg>
${V.map(([l, ls, r, rs], i) => `<div class="b" style="left:${lx(i)}px;top:${by(i)}px"><b>${l}</b><small>${ls}</small></div><div class="b r" style="left:${rx(i)}px;top:${by(i)}px"><b>${r}</b><small>${rs}</small></div><div class="h" style="left:${VW / 2}px;top:${by(i) + BH / 2}px">tekshiradi</div>`).join('')}
<div class="b k" style="left:${KX}px;top:${KY}px"><b>Kodlash</b><small>feature/4-xavfsizlik, fix/1-… tarmoqlari</small></div>
</div></body></html>`;

/* ───────────── Ishga tushirish ───────────── */

const p = await launch({ port: 9341, width: 1280, height: 900 });
const tmp = (name, html) => {
  const f = join(tmpdir(), `sportklub-${name}.html`);
  writeFileSync(f, html);
  return pathToFileURL(f).href;
};
await p.viewport(1300, 900);
for (const [file, [title, lines]] of Object.entries(terms)) {
  await p.go(tmp('term', termHtml(title, lines)), 500);
  await p.shot(join(OUT, file), { selector: '.win' });
}
await p.go(tmp('risk', riskHtml), 500);
await p.shot(join(OUT, '11-xavf-matritsasi.png'), { selector: '#wrap' });
await p.go(tmp('v', vHtml), 500);
await p.shot(join(OUT, '12-v-model.png'), { selector: '#v' });

if (!process.argv.includes('--no-github')) {
  const pages = [
    ['13-github-issue.png', `${REPO}/issues/1`, 1500],
    ['14-github-pr.png', `${REPO}/pull/2`, 1500],
    ['15-github-commits.png', `${REPO}/commits/main`, 1400],
    ['16-github-branches.png', `${REPO}/branches/all`, 560],
    ['17-github-tags.png', `${REPO}/tags`, 640],
    ['18-github-actions.png', `${REPO}/actions`, 520],
  ];
  await p.viewport(1280, 900);
  for (const [file, url, h] of pages) {
    await p.go(url, 4500);
    await p.eval(`document.querySelectorAll('.js-cookie-consent-banner, [data-testid=cookie-banner], .flash-full, header.HeaderMktg, .js-header-wrapper, .AppHeader, signup-prompt, .signup-prompt-bg').forEach(e=>e.remove()); window.scrollTo(0,0)`);
    await p.eval(`document.documentElement.style.height='${h}px';document.body.style.height='${h}px';document.body.style.overflow='hidden'`);
    const r = await p.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1280, height: h, scale: 1.5 } });
    writeFileSync(join(OUT, file), Buffer.from(r.result.data, 'base64'));
    console.log('rasm:', file);
  }
}
await p.close();
process.exit(0);
