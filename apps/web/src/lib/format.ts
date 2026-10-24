import { diffDays, MONTHS, MONTHS_SHORT, parseISODate, todayISO, WEEKDAYS, weekdayIndex } from '@sportklub/shared';

const group = (n: number) =>
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

/** 350000 → "350 000 so'm" */
export function formatMoney(n: number, withCurrency = true): string {
  const sign = n < 0 ? '−' : '';
  return `${sign}${group(Math.abs(n))}${withCurrency ? " so'm" : ''}`;
}

const trim = (n: number) => {
  const s = n.toFixed(Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : 2);
  return (s.includes('.') ? s.replace(/\.?0+$/, '') : s).replace('.', ',');
};

/** 1 250 000 → "1,25 mln" */
export function formatCompactMoney(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${trim(n / 1e9)} mlrd`;
  if (abs >= 1e6) return `${trim(n / 1e6)} mln`;
  if (abs >= 1e3) return `${trim(n / 1e3)} ming`;
  return String(Math.round(n));
}

export function formatNumber(n: number): string {
  return group(n);
}

export function formatPercent(n: number): string {
  return `${Math.round(n)}%`;
}

/** 2026-10-25 → "25 okt 2026" */
export function formatDate(iso: string | null | undefined, withYear = true): string {
  if (!iso) return '—';
  const d = parseISODate(iso.slice(0, 10));
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`;
}

/** 2026-10-25 → "25-oktabr, 2026" */
export function formatDateLong(iso: string): string {
  const d = parseISODate(iso.slice(0, 10));
  return `${d.getDate()}-${MONTHS[d.getMonth()]!.toLowerCase()}, ${d.getFullYear()}`;
}

/** "Dushanba, 25-oktabr" */
export function formatDayTitle(iso: string): string {
  const d = parseISODate(iso);
  return `${WEEKDAYS[weekdayIndex(iso)]}, ${d.getDate()}-${MONTHS[d.getMonth()]!.toLowerCase()}`;
}

export function formatDateTime(isoDateTime: string): string {
  const d = new Date(isoDateTime);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${hh}:${mm}`;
}

/** "2026-10" → "Okt" */
export function formatMonthShort(key: string): string {
  const s = MONTHS_SHORT[Number(key.slice(5, 7)) - 1] ?? key;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "2026-10" → "Oktabr 2026" */
export function formatMonthLong(key: string): string {
  return `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
}

/** Bugundan nisbiy: "bugun", "ertaga", "3 kun oldin" */
export function formatRelativeDay(iso: string): string {
  const d = diffDays(iso.slice(0, 10), todayISO());
  if (d === 0) return 'bugun';
  if (d === 1) return 'ertaga';
  if (d === -1) return 'kecha';
  return d > 0 ? `${d} kundan keyin` : `${-d} kun oldin`;
}

export function formatTimeAgo(isoDateTime: string): string {
  const sec = Math.round((Date.now() - new Date(isoDateTime).getTime()) / 1000);
  if (sec < 60) return 'hozirgina';
  if (sec < 3600) return `${Math.floor(sec / 60)} daqiqa oldin`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} soat oldin`;
  return formatDateTime(isoDateTime);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

export function shortName(name: string): string {
  const [first, last] = name.split(/\s+/);
  return last ? `${first} ${last[0]}.` : (first ?? name);
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Xayrli tun';
  if (h < 12) return 'Xayrli tong';
  if (h < 18) return 'Xayrli kun';
  return 'Xayrli kech';
}
