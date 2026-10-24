import { addDays, addMonths, endOfMonth, startOfMonth, startOfWeek, todayISO, type ISODate } from '@sportklub/shared';

export type RangeKey = 'today' | 'week' | 'month' | 'prevMonth' | 'quarter' | 'year' | 'all';

export interface RangeOption {
  key: RangeKey;
  label: string;
  from?: ISODate;
  to?: ISODate;
}

export function rangePresets(): RangeOption[] {
  const t = todayISO();
  const prev = addMonths(startOfMonth(t), -1);
  return [
    { key: 'today', label: 'Bugun', from: t, to: t },
    { key: 'week', label: 'Shu hafta', from: startOfWeek(t), to: addDays(startOfWeek(t), 6) },
    { key: 'month', label: 'Shu oy', from: startOfMonth(t), to: endOfMonth(t) },
    { key: 'prevMonth', label: "O'tgan oy", from: prev, to: endOfMonth(prev) },
    { key: 'quarter', label: '3 oy', from: addMonths(startOfMonth(t), -2), to: endOfMonth(t) },
    { key: 'year', label: '12 oy', from: addMonths(startOfMonth(t), -11), to: endOfMonth(t) },
    { key: 'all', label: 'Barchasi' },
  ];
}

export function findRange(key: RangeKey): RangeOption {
  return rangePresets().find((r) => r.key === key)!;
}
