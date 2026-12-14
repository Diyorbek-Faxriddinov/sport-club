/*
 * Factory Method patterni (3-topshiriq, 3-band — yaratuvchi guruh).
 * Sahifalar jadvalni qaysi formatda va qanday tuzilishini bilmaydi: ExporterFactory.create(format)
 * kerakli eksportchini yaratadi. Yangi format (masalan, XLSX) qo'shish uchun bitta sinf yoziladi
 * va ro'yxatga olinadi — sahifalar kodi o'zgarmaydi.
 * Bu fayl DOM'ga bog'liq emas (node:test bilan sinaladi); yuklab berish — download.ts da.
 */

export type Cell = string | number | null | undefined;
export type ExportFormat = 'csv' | 'json' | 'html';

export interface TableData {
  title: string;
  header: string[];
  rows: Cell[][];
}

/** Product */
export interface Exporter {
  readonly format: ExportFormat;
  readonly label: string;
  readonly extension: string;
  readonly mimeType: string;
  render(data: TableData): string;
}

const text = (v: Cell) => (v === null || v === undefined ? '' : String(v));

/**
 * CSV (formula) in'eksiyasidan himoya — OWASP A03 (4-topshiriq, 2-band).
 * Excel «=», «+», «-», «@», TAB yoki CR bilan boshlangan katakni formula sifatida bajaradi:
 * mijoz ismiga «=HYPERLINK(...)» yozilsa, eksport faylini ochgan buxgalter havolaga ma'lumot yuborib qo'yishi mumkin.
 * Bunday matn oldiga «'» qo'yiladi — Excel uni oddiy matn deb ko'rsatadi. Sonlar (masalan, −350000) o'zgarmaydi.
 */
const FORMULA_START = /^[=+\-@\t\r]/;
export function neutralizeFormula(v: Cell): string {
  const s = text(v);
  return typeof v === 'string' && FORMULA_START.test(s) ? `'${s}` : s;
}

/** Excel to'g'ri ochishi uchun UTF-8 BOM va ";" ajratkich */
export class CsvExporter implements Exporter {
  readonly format = 'csv';
  readonly label = 'CSV (Excel)';
  readonly extension = 'csv';
  readonly mimeType = 'text/csv;charset=utf-8';

  render({ header, rows }: TableData): string {
    const esc = (v: Cell) => {
      const s = neutralizeFormula(v);
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return '﻿' + [header, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
  }
}

/** Ustun nomlari kalit bo'lgan obyektlar massivi — boshqa tizimlarga uzatish uchun */
export class JsonExporter implements Exporter {
  readonly format = 'json';
  readonly label = 'JSON';
  readonly extension = 'json';
  readonly mimeType = 'application/json;charset=utf-8';

  render({ header, rows }: TableData): string {
    return JSON.stringify(
      rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? null]))),
      null,
      2,
    );
  }
}

const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Chop etishga tayyor sahifa — brauzerning «PDF sifatida saqlash» funksiyasi bilan PDF olinadi */
export class HtmlExporter implements Exporter {
  readonly format = 'html';
  readonly label = 'Chop etish / PDF';
  readonly extension = 'html';
  readonly mimeType = 'text/html;charset=utf-8';

  constructor(private readonly now: () => Date = () => new Date()) {}

  render({ title, header, rows }: TableData): string {
    const d = this.now();
    const stamp = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
    const head = header.map((h) => `<th>${escHtml(h)}</th>`).join('');
    const body = rows.map((r) => `<tr>${r.map((c) => `<td>${escHtml(text(c))}</td>`).join('')}</tr>`).join('');
    return `<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>${escHtml(title)}</title>
<style>body{font:12px/1.4 system-ui,'Segoe UI',sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0 0 4px}p{margin:0 0 14px;color:#666}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:5px 7px;text-align:left}th{background:#f2f2f2}
tr:nth-child(even) td{background:#fafafa}@media print{body{margin:0}}</style></head>
<body><h1>${escHtml(title)}</h1><p>Sport Klub · ${stamp} · ${rows.length} ta yozuv</p><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`;
  }
}

/** Creator: format bo'yicha eksportchi yaratadi (Factory Method) */
export class ExporterFactory {
  private static readonly registry = new Map<ExportFormat, () => Exporter>([
    ['csv', () => new CsvExporter()],
    ['json', () => new JsonExporter()],
    ['html', () => new HtmlExporter()],
  ]);

  static create(format: ExportFormat): Exporter {
    const make = this.registry.get(format);
    if (!make) throw new Error(`Noma'lum eksport formati: ${format}`);
    return make();
  }

  /** Yangi formatni ro'yxatga olish (mavjud kod o'zgarmaydi) */
  static register(format: ExportFormat, make: () => Exporter) {
    this.registry.set(format, make);
  }

  static formats(): Exporter[] {
    return [...this.registry.values()].map((make) => make());
  }
}
