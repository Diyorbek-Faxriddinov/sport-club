import type { ISODate } from './dates';
import type { ID } from './types';

/*
 * Jadval to'qnashuvlari — Strategy patterni (3-topshiriq, 4-band refaktoringi).
 * Har bir qoida alohida obyekt: yangi qoida (masalan, zal sig'imi) qo'shish uchun
 * faqat yangi ConflictRule yoziladi, detectConflicts() o'zgarmaydi.
 * API ham, mock server ham shu moduldan foydalanadi.
 */

/** Jadvalda mavjud mashg'ulot */
export interface ScheduledClass {
  title: string;
  date: ISODate;
  startTime: string;
  endTime: string;
  coachId: ID;
  room: string | null;
  groupId: ID | null;
  groupName?: string | null;
}

/** Qo'shilayotgan yoki tahrirlanayotgan mashg'ulot */
export interface ClassCandidate {
  startTime: string;
  endTime: string;
  coachId: ID;
  room: string | null;
  groupId: ID | null;
}

/** Strategy interfeysi */
export interface ConflictRule {
  readonly name: string;
  /** Vaqti kesishgan mavjud mashg'ulot shu qoida bo'yicha to'qnashsa — xabar, aks holda null */
  check(existing: ScheduledClass, next: ClassCandidate): string | null;
}

const when = (c: ScheduledClass) => `${c.date} ${c.startTime}–${c.endTime}`;

/** «1-zal», «1 zal», «1 ZAL» — bitta zal (Nilsen H5 tahlilida topilgan nuqson tuzatildi) */
export function normalizeRoom(room: string | null | undefined): string {
  return (room ?? '').toLowerCase().replace(/[\s\-_.]+/g, '');
}

export const coachRule: ConflictRule = {
  name: 'coach',
  check: (e, n) => (e.coachId === n.coachId ? `Murabbiy band: «${e.title}» (${when(e)})` : null),
};

export const roomRule: ConflictRule = {
  name: 'room',
  check: (e, n) => (n.room && normalizeRoom(e.room) === normalizeRoom(n.room) ? `${e.room} band: «${e.title}» (${when(e)})` : null),
};

export const groupRule: ConflictRule = {
  name: 'group',
  check: (e, n) => (n.groupId && e.groupId === n.groupId ? `${e.groupName ?? 'Guruh'} guruhida boshqa mashg'ulot: «${e.title}» (${when(e)})` : null),
};

/** Tartib muhim: bitta mashg'ulot uchun birinchi mos qoida xabari olinadi */
export const DEFAULT_CONFLICT_RULES: readonly ConflictRule[] = [coachRule, roomRule, groupRule];

export function timesOverlap(a: { startTime: string; endTime: string }, b: { startTime: string; endTime: string }): boolean {
  return a.startTime < b.endTime && a.endTime > b.startTime;
}

/** Kontekst: qoidalarni qanday qo'llashni biladi, lekin qoidalarning o'zini bilmaydi */
export function detectConflicts(existing: readonly ScheduledClass[], next: ClassCandidate, rules: readonly ConflictRule[] = DEFAULT_CONFLICT_RULES): string[] {
  const messages: string[] = [];
  for (const e of existing) {
    if (!timesOverlap(e, next)) continue;
    for (const rule of rules) {
      const msg = rule.check(e, next);
      if (msg) {
        messages.push(msg);
        break;
      }
    }
  }
  return messages;
}
