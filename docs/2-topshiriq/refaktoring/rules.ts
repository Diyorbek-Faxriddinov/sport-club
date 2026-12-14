// packages/shared/src/rules.ts — taklif etilayotgan yangi modul (2-topshiriq, 4.3-bo'lim)
// Abonement va jadval biznes qoidalari: sof funksiyalar, DB va HTTP'ga bog'liq emas.
// API (apps/api/src/routes) ham, mock server (apps/web/src/api/mock) ham shu funksiyalarni chaqiradi.

import { addDays, type ISODate } from './dates';
import type { MembershipStatus } from './types';

export interface DateSpan {
  startDate: ISODate;
  endDate: ISODate;
}

/** FR-05: abonement holati. Avval services/read.ts va mock/server.ts da alohida edi. */
export function membershipStatus(start: ISODate, end: ISODate, today: ISODate): MembershipStatus {
  return today < start ? 'upcoming' : today > end ? 'expired' : 'active';
}

/** Ikki sana oralig'i kesishadimi (chegaralar kiradi). */
export function spansOverlap(a: DateSpan, b: DateSpan): boolean {
  return a.startDate <= b.endDate && a.endDate >= b.startDate;
}

/** FR-06a: mijozning mavjud abonementlari ichidan yangi davr bilan ustma-ust tushganini topadi. */
export function findOverlap<T extends DateSpan>(existing: readonly T[], next: DateSpan): T | undefined {
  return existing.find((m) => spansOverlap(m, next));
}

/** 409 xabari — ikkala implementatsiyada so'zma-so'z bir xil bo'lishi uchun bitta joyda. */
export function overlapMessage(overlap: DateSpan): string {
  return `Bu davrda mijozning boshqa abonementi bor (${overlap.startDate} — ${overlap.endDate}). Yangisini ${addDays(overlap.endDate, 1)} dan boshlang.`;
}

export const OVERLAP_FIELD_MESSAGE = 'Mavjud abonement bilan ustma-ust';
