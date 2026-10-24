import type * as T from '@sportklub/shared';
import { diffDays } from '@sportklub/shared';
import { sql, type SQL } from 'drizzle-orm';
import { db, rows, type Executor } from '../db/client';
import { iso, isoReq, num, todayISO } from '../lib/format';

/*
 * O'qish qatlami: SQL qatorlarini frontend kutgan DTO'larga aylantiradi.
 * Jadval taxalluslari doim bir xil: cl=clients, m=memberships, py=payments, c=classes, a=attendance, g=training_groups.
 */

interface ListOpts {
  where?: SQL;
  order?: SQL;
  limit?: number;
  offset?: number;
}

const limitSql = (limit?: number, offset?: number) =>
  limit ? sql.raw(` LIMIT ${Math.trunc(limit)}${offset ? ` OFFSET ${Math.trunc(offset)}` : ''}`) : sql``;

/** `IN (...)` uchun xavfsiz ro'yxat (bo'sh ro'yxatni chaqiruvchi tekshiradi) */
export const inList = (ids: number[]) =>
  sql.join(
    ids.map((i) => sql`${i}`),
    sql`, `,
  );

/** WHERE qismlarini AND bilan birlashtiradi */
export const whereAll = (parts: (SQL | false | null | undefined)[]) => {
  const p = parts.filter((x): x is SQL => !!x);
  return p.length ? sql.join(p, sql` AND `) : sql`1=1`;
};

/** Mijoz holati SQL'da — filtrlash va guruhlash uchun (JS'dagi qoida bilan bir xil) */
export const clientStatusSql = (today: string) => sql`(CASE
  WHEN EXISTS (SELECT 1 FROM memberships ms WHERE ms.client_id = cl.id AND ${today} BETWEEN ms.start_date AND ms.end_date) THEN 'active'
  WHEN EXISTS (SELECT 1 FROM memberships ms WHERE ms.client_id = cl.id AND ms.start_date > ${today}) THEN 'upcoming'
  WHEN EXISTS (SELECT 1 FROM memberships ms WHERE ms.client_id = cl.id) THEN 'expired'
  ELSE 'none' END)`;

/** Joriy abonement: faol (eng kech tugaydigani) → eng yaqin boshlanadigani → oxirgisi */
const currentMembershipSql = (today: string) => sql`COALESCE(
  (SELECT ms.id FROM memberships ms WHERE ms.client_id = cl.id AND ${today} BETWEEN ms.start_date AND ms.end_date ORDER BY ms.end_date DESC LIMIT 1),
  (SELECT ms.id FROM memberships ms WHERE ms.client_id = cl.id AND ms.start_date > ${today} ORDER BY ms.start_date ASC LIMIT 1),
  (SELECT ms.id FROM memberships ms WHERE ms.client_id = cl.id ORDER BY ms.end_date DESC LIMIT 1))`;

export function membershipStatus(start: string, end: string, today: string): T.MembershipStatus {
  return today < start ? 'upcoming' : today > end ? 'expired' : 'active';
}

/* ───────────── Abonementlar ───────────── */

interface MembershipRaw {
  id: number;
  clientId: number;
  clientName: string;
  planId: number;
  planName: string;
  planColor: string;
  startDate: string;
  endDate: string;
  price: number;
  visitLimit: number | null;
  createdAt: string | Date;
  paidAmount: number;
  visitsUsed: number;
}

export async function loadMemberships(opts: ListOpts = {}, ex: Executor = db): Promise<T.Membership[]> {
  const today = todayISO();
  const list = await rows<MembershipRaw>(
    sql`SELECT m.id, m.client_id AS clientId, cl.full_name AS clientName, m.plan_id AS planId, p.name AS planName, p.color AS planColor,
        m.start_date AS startDate, m.end_date AS endDate, m.price, p.visit_limit AS visitLimit, m.created_at AS createdAt,
        (SELECT COALESCE(SUM(py.amount), 0) FROM payments py WHERE py.membership_id = m.id AND py.status = 'paid') AS paidAmount,
        (SELECT COUNT(*) FROM attendance a JOIN classes c ON c.id = a.class_id
          WHERE a.client_id = m.client_id AND a.status <> 'absent' AND c.date BETWEEN m.start_date AND m.end_date) AS visitsUsed
      FROM memberships m
      JOIN clients cl ON cl.id = m.client_id
      JOIN plans p ON p.id = m.plan_id
      WHERE ${opts.where ?? sql`1=1`}
      ORDER BY ${opts.order ?? sql`m.start_date DESC, m.id DESC`}${limitSql(opts.limit, opts.offset)}`,
    ex,
  );
  return list.map((r) => {
    const status = membershipStatus(r.startDate, r.endDate, today);
    const totalDays = diffDays(r.endDate, r.startDate) + 1;
    return {
      id: r.id,
      clientId: r.clientId,
      clientName: r.clientName,
      planId: r.planId,
      planName: r.planName,
      planColor: r.planColor,
      startDate: r.startDate,
      endDate: r.endDate,
      price: num(r.price),
      paidAmount: num(r.paidAmount),
      status,
      daysLeft: status === 'expired' ? 0 : status === 'upcoming' ? totalDays : diffDays(r.endDate, today) + 1,
      totalDays,
      visitLimit: r.visitLimit,
      visitsUsed: num(r.visitsUsed),
      createdAt: isoReq(r.createdAt),
    };
  });
}

/* ───────────── Mijozlar ───────────── */

interface ClientRaw {
  id: number;
  fullName: string;
  phone: string;
  gender: T.Gender | null;
  birthDate: string | null;
  groupId: number | null;
  groupName: string | null;
  groupColor: string | null;
  note: string | null;
  createdAt: string | Date;
  debt: number;
  currentMembershipId: number | null;
}

export async function loadClients(opts: ListOpts = {}, ex: Executor = db): Promise<T.Client[]> {
  const today = todayISO();
  const list = await rows<ClientRaw>(
    sql`SELECT cl.id, cl.full_name AS fullName, cl.phone, cl.gender, cl.birth_date AS birthDate, cl.group_id AS groupId,
        g.name AS groupName, g.color AS groupColor, cl.note, cl.created_at AS createdAt,
        (SELECT COALESCE(SUM(py.amount), 0) FROM payments py WHERE py.client_id = cl.id AND py.status = 'pending') AS debt,
        ${currentMembershipSql(today)} AS currentMembershipId
      FROM clients cl
      LEFT JOIN training_groups g ON g.id = cl.group_id
      WHERE ${opts.where ?? sql`1=1`}
      ORDER BY ${opts.order ?? sql`cl.full_name ASC, cl.id ASC`}${limitSql(opts.limit, opts.offset)}`,
    ex,
  );
  const ids = [...new Set(list.map((c) => c.currentMembershipId).filter((x): x is number => x !== null))];
  const ms = ids.length ? await loadMemberships({ where: sql`m.id IN (${inList(ids)})` }, ex) : [];
  const byId = new Map(ms.map((m) => [m.id, m]));

  return list.map((c) => {
    const m = c.currentMembershipId ? byId.get(c.currentMembershipId) : undefined;
    return {
      id: c.id,
      fullName: c.fullName,
      phone: c.phone,
      gender: c.gender,
      birthDate: c.birthDate,
      groupId: c.groupId,
      groupName: c.groupName,
      groupColor: c.groupColor,
      note: c.note,
      createdAt: isoReq(c.createdAt),
      status: m?.status ?? 'none',
      currentMembership: m
        ? { id: m.id, planName: m.planName, planColor: m.planColor, startDate: m.startDate, endDate: m.endDate, daysLeft: m.daysLeft, totalDays: m.totalDays, status: m.status }
        : null,
      debt: num(c.debt),
    };
  });
}

/* ───────────── To'lovlar ───────────── */

interface PaymentRaw {
  id: number;
  clientId: number;
  clientName: string;
  membershipId: number | null;
  planName: string | null;
  amount: number;
  method: T.PaymentMethod;
  status: T.PaymentStatus;
  paidOn: string;
  note: string | null;
  createdById: number | null;
  createdByName: string | null;
  createdAt: string | Date;
}

export async function loadPayments(opts: ListOpts = {}, ex: Executor = db): Promise<T.Payment[]> {
  const list = await rows<PaymentRaw>(
    sql`SELECT py.id, py.client_id AS clientId, cl.full_name AS clientName, py.membership_id AS membershipId, pl.name AS planName,
        py.amount, py.method, py.status, py.paid_on AS paidOn, py.note, py.created_by AS createdById, u.full_name AS createdByName, py.created_at AS createdAt
      FROM payments py
      JOIN clients cl ON cl.id = py.client_id
      LEFT JOIN memberships m ON m.id = py.membership_id
      LEFT JOIN plans pl ON pl.id = m.plan_id
      LEFT JOIN users u ON u.id = py.created_by
      WHERE ${opts.where ?? sql`1=1`}
      ORDER BY ${opts.order ?? sql`py.paid_on DESC, py.id DESC`}${limitSql(opts.limit, opts.offset)}`,
    ex,
  );
  return list.map((p) => ({ ...p, amount: num(p.amount), createdAt: isoReq(p.createdAt) }));
}

/* ───────────── Mashg'ulotlar ───────────── */

interface SessionRaw {
  id: number;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  groupId: number | null;
  groupName: string | null;
  groupColor: string | null;
  coachId: number;
  coachName: string;
  room: string | null;
  capacity: number | null;
  rosterSize: number;
  markedCount: number;
  presentCount: number;
}

export async function loadSessions(opts: ListOpts = {}, ex: Executor = db): Promise<T.ClassSession[]> {
  const list = await rows<SessionRaw>(
    sql`SELECT c.id, c.title, c.date, TIME_FORMAT(c.start_time, '%H:%i') AS startTime, TIME_FORMAT(c.end_time, '%H:%i') AS endTime,
        c.group_id AS groupId, g.name AS groupName, g.color AS groupColor, c.coach_id AS coachId, u.full_name AS coachName,
        c.room, c.capacity,
        (SELECT COUNT(*) FROM attendance a WHERE a.class_id = c.id) AS markedCount,
        (SELECT COUNT(*) FROM attendance a WHERE a.class_id = c.id AND a.status <> 'absent') AS presentCount,
        CASE WHEN c.group_id IS NULL THEN (SELECT COUNT(*) FROM attendance a WHERE a.class_id = c.id)
             ELSE (SELECT COUNT(*) FROM clients cg WHERE cg.group_id = c.group_id) END AS rosterSize
      FROM classes c
      LEFT JOIN training_groups g ON g.id = c.group_id
      JOIN users u ON u.id = c.coach_id
      WHERE ${opts.where ?? sql`1=1`}
      ORDER BY ${opts.order ?? sql`c.date ASC, c.start_time ASC, c.id ASC`}${limitSql(opts.limit, opts.offset)}`,
    ex,
  );
  return list.map((s) => ({ ...s, rosterSize: num(s.rosterSize), markedCount: num(s.markedCount), presentCount: num(s.presentCount) }));
}

/* ───────────── Davomat ───────────── */

interface AttendanceRaw {
  id: number;
  classId: number;
  classTitle: string;
  date: string;
  startTime: string;
  clientId: number;
  clientName: string;
  status: T.AttendanceStatus;
  markedByName: string | null;
  markedAt: string | Date;
}

export async function loadAttendance(opts: ListOpts = {}, ex: Executor = db): Promise<T.AttendanceRecord[]> {
  const list = await rows<AttendanceRaw>(
    sql`SELECT a.id, a.class_id AS classId, c.title AS classTitle, c.date, TIME_FORMAT(c.start_time, '%H:%i') AS startTime,
        a.client_id AS clientId, cl.full_name AS clientName, a.status, u.full_name AS markedByName, a.marked_at AS markedAt
      FROM attendance a
      JOIN classes c ON c.id = a.class_id
      JOIN clients cl ON cl.id = a.client_id
      LEFT JOIN users u ON u.id = a.marked_by
      WHERE ${opts.where ?? sql`1=1`}
      ORDER BY ${opts.order ?? sql`c.date DESC, c.start_time DESC, a.id DESC`}${limitSql(opts.limit, opts.offset)}`,
    ex,
  );
  return list.map((a) => ({ ...a, markedAt: isoReq(a.markedAt) }));
}

/** Roster: guruh a'zolari + shu mashg'ulotda belgisi bor boshqa mijozlar */
export async function loadRoster(session: T.ClassSession, ex: Executor = db): Promise<T.Roster> {
  const today = todayISO();
  const entries = await rows<T.RosterEntry>(
    sql`SELECT cl.id AS clientId, cl.full_name AS fullName, cl.phone, a.status, ${clientStatusSql(today)} AS membershipStatus
      FROM clients cl
      LEFT JOIN attendance a ON a.class_id = ${session.id} AND a.client_id = cl.id
      WHERE ${session.groupId ? sql`cl.group_id = ${session.groupId} OR ` : sql``}a.id IS NOT NULL
      ORDER BY cl.full_name ASC`,
    ex,
  );
  return { session, entries, editable: session.date <= today };
}

/* ───────────── Katalog ───────────── */

interface GroupRaw {
  id: number;
  name: string;
  description: string | null;
  color: string;
  coachId: number | null;
  coachName: string | null;
  clientCount: number;
  createdAt: string | Date;
}

export async function loadGroups(where?: SQL, ex: Executor = db): Promise<T.Group[]> {
  const list = await rows<GroupRaw>(
    sql`SELECT g.id, g.name, g.description, g.color, g.coach_id AS coachId, u.full_name AS coachName,
        (SELECT COUNT(*) FROM clients cl WHERE cl.group_id = g.id) AS clientCount, g.created_at AS createdAt
      FROM training_groups g LEFT JOIN users u ON u.id = g.coach_id
      WHERE ${where ?? sql`1=1`}
      ORDER BY g.name ASC`,
    ex,
  );
  return list.map((g) => ({ ...g, clientCount: num(g.clientCount), createdAt: isoReq(g.createdAt) }));
}

interface PlanRaw {
  id: number;
  name: string;
  description: string | null;
  durationDays: number;
  price: number;
  visitLimit: number | null;
  color: string;
  isActive: number | boolean;
  soldCount: number;
  activeCount: number;
}

export async function loadPlans(where?: SQL, ex: Executor = db): Promise<T.Plan[]> {
  const today = todayISO();
  const list = await rows<PlanRaw>(
    sql`SELECT p.id, p.name, p.description, p.duration_days AS durationDays, p.price, p.visit_limit AS visitLimit, p.color, p.is_active AS isActive,
        (SELECT COUNT(*) FROM memberships m WHERE m.plan_id = p.id) AS soldCount,
        (SELECT COUNT(*) FROM memberships m WHERE m.plan_id = p.id AND ${today} BETWEEN m.start_date AND m.end_date) AS activeCount
      FROM plans p
      WHERE ${where ?? sql`1=1`}
      ORDER BY p.duration_days ASC, p.price ASC`,
    ex,
  );
  return list.map((p) => ({ ...p, price: num(p.price), isActive: !!p.isActive, soldCount: num(p.soldCount), activeCount: num(p.activeCount) }));
}

/* ───────────── Yordamchilar ───────────── */

export async function count(query: SQL, ex: Executor = db): Promise<number> {
  const [r] = await rows<{ n: number }>(query, ex);
  return num(r?.n);
}

export function paginate<V>(items: V[], total: number, page: number, pageSize: number): T.Paginated<V> {
  return { items, total, page, pageSize };
}

export { iso };
