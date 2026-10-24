import { parseISODate, todayISO } from '@sportklub/shared';

export { todayISO };

/** DATETIME → ISO. Drizzle xom so'rovlarda 'YYYY-MM-DD HH:MM:SS.mmm' (UTC) satr, ba'zan Date qaytaradi */
export function iso(v: Date | string | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  return v.includes('T') ? new Date(v).toISOString() : new Date(`${v.replace(' ', 'T')}Z`).toISOString();
}

export const isoReq = (v: Date | string) => iso(v)!;

/** Mahalliy kun boshlanishi (00:00) — created_at kabi UTC vaqtlarni sana bo'yicha solishtirish uchun */
export const dayStart = (date: string) => parseISODate(date);

/** Ertangi kun boshlanishi — `< dayEnd(to)` ko'rinishida ishlatiladi */
export function dayEnd(date: string): Date {
  const d = parseISODate(date);
  d.setDate(d.getDate() + 1);
  return d;
}

/** Date → mahalliy sana (YYYY-MM-DD) */
export function localDate(v: Date | string): string {
  const d = new Date(iso(v)!);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const money = (n: number) => `${n.toLocaleString('ru-RU')} so'm`;

/** LIKE uchun foydalanuvchi matnidagi % va _ ni zararsizlantirish */
export const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export const pct = (part: number, total: number) => (total ? Math.round((part / total) * 1000) / 10 : 0);

export const num = (v: unknown) => Number(v ?? 0);
