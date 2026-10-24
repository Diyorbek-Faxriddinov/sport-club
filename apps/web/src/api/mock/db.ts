import type { ISODate } from '@sportklub/shared';
import { addDays, todayISO } from '@sportklub/shared';
import { createDemoData, type DemoData } from '@sportklub/shared/demo';

export type {
  AttendanceRow,
  AuditRow,
  ClassRow,
  ClientRow,
  GroupRow,
  MembershipRow,
  PaymentRow,
  PlanRow,
  UserRow,
} from '@sportklub/shared/demo';

/** Brauzerdagi "baza": demo jadvallar + mock'ga xos holat */
export interface MockDB extends DemoData {
  version: number;
  seededOn: ISODate;
  loginFails: Record<string, { count: number; until: number }>;
}

const KEY = 'sportklub.mockdb';
const DB_VERSION = 1;
/** Demo ma'lumotlar shuncha kundan eskirsa, qayta yaratiladi (sanalar "bugun"ga nisbatan) */
const STALE_DAYS = 21;

let db: MockDB | null = null;

function createSeed(): MockDB {
  return { ...createDemoData(), version: DB_VERSION, seededOn: todayISO(), loginFails: {} };
}

export function getDB(): MockDB {
  if (db) return db;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDB;
      if (parsed.version === DB_VERSION && parsed.seededOn >= addDays(todayISO(), -STALE_DAYS)) db = parsed;
    }
  } catch {
    /* buzilgan ma'lumot — qayta yaratamiz */
  }
  if (!db) {
    db = createSeed();
    saveDB();
  }
  return db;
}

export function saveDB() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* localStorage to'lgan yoki yopiq — xotirada ishlashda davom etamiz */
  }
}

export function resetDB() {
  db = createSeed();
  saveDB();
}

export function nextId(rows: { id: number }[]): number {
  let max = 0;
  for (const r of rows) if (r.id > max) max = r.id;
  return max + 1;
}
