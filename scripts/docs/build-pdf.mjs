// Markdown hisobot → HTML (titul varag'i + A4 uslub) → PDF (sahifa raqamlari bilan).
// Ishlatish:  node scripts/docs/build-pdf.mjs 4
// Tashqi paket kerak emas: hisobotlarda ishlatiladigan Markdown qismi (sarlavha, jadval, ro'yxat,
// kod bloki, rasm, qalin/kursiv, havola) shu yerda o'girilib, Chrome orqali PDF'ga chop etiladi.
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from './cdp.mjs';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));

/** Har bir topshiriq uchun titul ma'lumotlari */
const REPORTS = {
  4: {
    dir: 'docs/4-topshiriq',
    file: 'Sport_Klub_4-topshiriq',
    theme: 'Xavfsizlik, testlash va konfiguratsiyani boshqarish',
    intro: '**Loyiha haqida qisqacha.**',
  },
};

const n = process.argv[2] ?? '4';
const R = REPORTS[n];
if (!R) throw new Error(`Noma'lum topshiriq: ${n}`);
const DIR = join(ROOT, R.dir);
const MD = join(DIR, `${R.file}.md`);
const OUT = join(DIR, `${R.file}.pdf`);
const HTML = join(tmpdir(), `sportklub-${R.file}.html`);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(esc(c)) - 1}\u0000`);
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s)<]+)/g, '$1<a href="$2">$2</a>')
    .replace(/\\\|/g, '|');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[+i]}</code>`);
}

function render(md) {
  const lines = md.split(/\r?\n/);
  const out = [];
  let i = 0;
  const listStack = [];
  const closeLists = (indent = -1) => {
    while (listStack.length && listStack.at(-1).indent > indent) out.push(`</li></${listStack.pop().tag}>`);
  };
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) {
      closeLists();
      const lang = l.slice(3).trim();
      const buf = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) buf.push(lines[i]);
      i++;
      out.push(`<pre class="${lang}"><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }
    const img = l.match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
    if (img) {
      closeLists();
      out.push(`<figure><img src="${pathToFileURL(join(DIR, img[2])).href}"><figcaption>${inline(img[1])}</figcaption></figure>`);
      i++;
      continue;
    }
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      closeLists();
      const lvl = h[1].length;
      const cls = lvl === 2 && /^(I{1,3}V?\.|IV\.|V\.|Nazorat|Xulosa|Adabiyotlar|Ilova)/.test(h[2]) ? ' class="pb"' : '';
      out.push(`<h${lvl}${cls}>${inline(h[2])}</h${lvl}>`);
      i++;
      continue;
    }
    if (/^---\s*$/.test(l)) {
      closeLists();
      i++;
      continue;
    }
    if (/^>\s?/.test(l)) {
      closeLists();
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`);
      continue;
    }
    if (/^\|/.test(l)) {
      closeLists();
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      const empty = head.every((c) => !c);
      out.push(
        `<table${empty ? ' class="kv"' : ''}>${empty ? '' : `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>`}<tbody>${body
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table>`,
      );
      continue;
    }
    const li = l.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (li) {
      const indent = li[1].length;
      const tag = /\d/.test(li[2]) ? 'ol' : 'ul';
      if (!listStack.length || indent > listStack.at(-1).indent) {
        out.push(`<${tag}>`);
        listStack.push({ indent, tag });
      } else {
        closeLists(indent);
        out.push('</li>');
      }
      out.push(`<li>${inline(li[3])}`);
      i++;
      continue;
    }
    if (/^\s+\S/.test(l) && listStack.length) {
      out.push(`<p>${inline(l.trim())}</p>`);
      i++;
      continue;
    }
    if (!l.trim()) {
      if (listStack.length && /^\s+\S/.test(lines[i + 1] ?? '')) {
        i++;
        continue;
      }
      closeLists();
      i++;
      continue;
    }
    closeLists();
    const buf = [l];
    while (i + 1 < lines.length && lines[i + 1].trim() && !/^(#|\||!\[|```|>|\s*([-*]|\d+\.)\s)/.test(lines[i + 1])) buf.push(lines[++i]);
    i++;
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  closeLists();
  return out.join('\n');
}

const md = readFileSync(MD, 'utf8');
const start = md.indexOf(R.intro);
if (start < 0) throw new Error(`Hisobotda «${R.intro}» topilmadi`);
const body = render(`## Kirish\n\n${md.slice(start)}`);

const title = `<section class="title">
  <div class="uni">MUHAMMAD AL-XORAZMIY NOMIDAGI<br>TOSHKENT AXBOROT TEXNOLOGIYALARI UNIVERSITETI</div>
  <div class="fan">«Dasturiy injiniringga kirish» fani</div>
  <div class="big">${n}-TOPSHIRIQ</div>
  <div class="theme">${R.theme}</div>
  <div class="var">11-variant — «Sport Klub»</div>
  <p class="desc">Sport klubi uchun veb-tizim: mijozlar, abonementlar, to‘lovlar, mashg‘ulotlar jadvali, davomat va hisobotlar; 5 ta rol.
  React 19 + TypeScript (frontend), Express 5 + MySQL 8 (backend).</p>
  <table class="who"><tr><td>Bajardi:</td><td><b>Faxriddinov Diyorbek Otabekovich</b></td></tr>
  <tr><td>Guruh:</td><td>312-24</td></tr><tr><td>Tekshirdi:</td><td>Nuritdinov Nurbek</td></tr>
  <tr><td>Kod:</td><td>github.com/Diyorbek-Faxriddinov/sport-club</td></tr></table>
  <div class="city">Toshkent — 2026</div>
</section>`;

const css = `@page{size:A4;margin:16mm 16mm 18mm}
body{font:11pt/1.45 'Times New Roman',Times,serif;color:#111}
h1,h2,h3,h4{font-family:'Segoe UI',Arial,sans-serif;color:#111;break-after:avoid}
h2{font-size:15pt;margin:18pt 0 6pt;border-bottom:1.5px solid #333;padding-bottom:3pt}
h2.pb{break-before:page}
h3{font-size:12.5pt;margin:14pt 0 5pt}h4{font-size:11.5pt;margin:12pt 0 4pt}
p{margin:0 0 6pt;text-align:justify}ul,ol{margin:0 0 6pt 18pt;padding:0}li{margin:0 0 2pt}li p{margin:2pt 0}
blockquote{margin:4pt 0 8pt;padding:4pt 10pt;border-left:3pt solid #999;background:#f7f7f7;font-size:10.5pt}
table{width:100%;border-collapse:collapse;margin:4pt 0 10pt;font:8.6pt/1.35 'Segoe UI',Arial,sans-serif;break-inside:auto}
th,td{border:0.6pt solid #888;padding:3pt 4pt;vertical-align:top;text-align:left}th{background:#ececec}
tr{break-inside:avoid}table.kv td:first-child{width:28%;font-weight:600;background:#f6f6f6}
code{font:8.6pt Consolas,'Courier New',monospace;background:#f2f2f2;padding:0 2px;border-radius:2px}
pre{background:#f6f8fa;border:0.6pt solid #ccc;border-radius:3px;padding:6pt 8pt;white-space:pre-wrap;break-inside:avoid;margin:4pt 0 10pt}
pre code{background:none;padding:0;font-size:7.9pt;line-height:1.35}
pre.diff code{font-size:7.6pt}
figure{margin:6pt 0 12pt;text-align:center;break-inside:avoid}figure img{max-width:100%;max-height:200mm;border:0.6pt solid #ccc}
figcaption{font:italic 9.5pt 'Times New Roman',serif;margin-top:3pt;color:#333}
a{color:#0b57d0;text-decoration:none}strong{font-weight:700}
.title{height:250mm;display:flex;flex-direction:column;align-items:center;text-align:center;break-after:page;font-family:'Times New Roman',serif}
.title .uni{font-size:13pt;font-weight:700;margin-top:6mm;line-height:1.4}.title .fan{margin-top:38mm;font-size:13pt}
.title .big{margin-top:10mm;font:700 26pt 'Segoe UI',Arial,sans-serif;letter-spacing:2px}.title .theme{margin-top:4mm;font-size:15pt;font-weight:700;line-height:1.35}
.title .var{margin-top:8mm;font-size:14pt}.title .desc{margin:10mm 18mm 0;font-size:11pt;text-align:center;color:#333}
.title .who{width:auto;margin:22mm 0 0 auto;font:12pt 'Times New Roman',serif}.title .who td{border:0;padding:2pt 6pt;background:none!important}
.title .city{margin-top:auto;font-size:12pt}`;

writeFileSync(HTML, `<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Sport Klub — ${n}-topshiriq</title><style>${css}</style></head><body>${title}${body}</body></html>`);

const p = await launch({ port: 9338 });
await p.go(pathToFileURL(HTML).href, 2500);
await p.pdf(OUT, {
  displayHeaderFooter: true,
  headerTemplate: '<div></div>',
  footerTemplate: `<div style="width:100%;font:8pt Segoe UI,Arial;color:#666;padding:0 16mm;display:flex;justify-content:space-between"><span>Faxriddinov D. · 312-24 · «Sport Klub» · ${n}-topshiriq</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
});
await p.close();
process.exit(0);
