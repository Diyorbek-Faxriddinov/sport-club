import type * as T from '@sportklub/shared';
import {
  addDays,
  addMonths,
  attendanceInputSchema,
  can,
  changePasswordSchema,
  classInputSchema,
  clientInputSchema,
  diffDays,
  endOfMonth,
  groupInputSchema,
  loginSchema,
  membershipInputSchema,
  monthKey,
  paymentInputSchema,
  planInputSchema,
  startOfMonth,
  startOfWeek,
  todayISO,
  userInputSchema,
  userUpdateSchema,
  weekdayIndex,
} from '@sportklub/shared';
import type { z } from 'zod';
import type { Api, ApiOptions } from '../contract';
import { ApiError } from '../errors';
import type { ClassRow, ClientRow, MembershipRow, MockDB, PaymentRow, UserRow } from './db';
import { getDB, nextId, saveDB } from './db';

/* ════════════════════ Infratuzilma ════════════════════ */

const LOCK_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

const delay = () => new Promise((r) => setTimeout(r, 160 + Math.random() * 300));
const clone = <V>(v: V): V => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as V));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const pct = (part: number, total: number) => (total ? Math.round((part / total) * 1000) / 10 : 0);
const money = (n: number) => `${n.toLocaleString('ru-RU')} so'm`;
const nowISO = () => new Date().toISOString();

function validate<Out>(schema: z.ZodType<Out>, input: unknown): Out {
  const r = schema.safeParse(input);
  if (!r.success) {
    const issues = r.error.issues.map((i) => ({ path: i.path.map((p) => (typeof p === 'symbol' ? String(p) : p)), message: i.message }));
    throw new ApiError(422, issues[0]?.message ?? "Ma'lumotlar noto'g'ri", { issues });
  }
  return r.data;
}

function paginate<V>(rows: V[], page = 1, pageSize = 12): T.Paginated<V> {
  const p = Math.max(1, page);
  return { items: rows.slice((p - 1) * pageSize, p * pageSize), total: rows.length, page: p, pageSize };
}

const notFound = (what: string) => new ApiError(404, `${what} topilmadi`);

/* ════════════════════ Indekslar va hosila maydonlar ════════════════════ */

/** Har so'rovda bir marta quriladigan qidiruv jadvallari */
function indexes(db: MockDB) {
  const today = todayISO();
  const users = new Map(db.users.map((u) => [u.id, u]));
  const clients = new Map(db.clients.map((c) => [c.id, c]));
  const groups = new Map(db.groups.map((g) => [g.id, g]));
  const plans = new Map(db.plans.map((p) => [p.id, p]));
  const classes = new Map(db.classes.map((c) => [c.id, c]));
  const attendanceByClass = new Map<number, T.AttendanceStatus[]>();
  const attendanceByClient = new Map<number, typeof db.attendance>();
  for (const a of db.attendance) {
    (attendanceByClass.get(a.classId) ?? attendanceByClass.set(a.classId, []).get(a.classId)!).push(a.status);
    (attendanceByClient.get(a.clientId) ?? attendanceByClient.set(a.clientId, []).get(a.clientId)!).push(a);
  }
  const groupSize = new Map<number, number>();
  for (const c of db.clients) if (c.groupId) groupSize.set(c.groupId, (groupSize.get(c.groupId) ?? 0) + 1);
  const paidByMembership = new Map<number, number>();
  const debtByClient = new Map<number, number>();
  for (const p of db.payments) {
    if (p.status === 'paid' && p.membershipId) paidByMembership.set(p.membershipId, (paidByMembership.get(p.membershipId) ?? 0) + p.amount);
    if (p.status === 'pending') debtByClient.set(p.clientId, (debtByClient.get(p.clientId) ?? 0) + p.amount);
  }
  const membershipsByClient = new Map<number, MembershipRow[]>();
  for (const m of db.memberships) (membershipsByClient.get(m.clientId) ?? membershipsByClient.set(m.clientId, []).get(m.clientId)!).push(m);

  const status = (m: MembershipRow): T.MembershipStatus => (today < m.startDate ? 'upcoming' : today > m.endDate ? 'expired' : 'active');

  const membership = (m: MembershipRow): T.Membership => {
    const plan = plans.get(m.planId);
    const st = status(m);
    const totalDays = diffDays(m.endDate, m.startDate) + 1;
    const visits = (attendanceByClient.get(m.clientId) ?? []).filter((a) => {
      const c = classes.get(a.classId);
      return a.status !== 'absent' && c && c.date >= m.startDate && c.date <= m.endDate;
    }).length;
    return {
      id: m.id,
      clientId: m.clientId,
      clientName: clients.get(m.clientId)?.fullName ?? "O'chirilgan mijoz",
      planId: m.planId,
      planName: plan?.name ?? '—',
      planColor: plan?.color ?? '#64748b',
      startDate: m.startDate,
      endDate: m.endDate,
      price: m.price,
      paidAmount: paidByMembership.get(m.id) ?? 0,
      status: st,
      daysLeft: st === 'expired' ? 0 : st === 'upcoming' ? totalDays : diffDays(m.endDate, today) + 1,
      totalDays,
      visitLimit: plan?.visitLimit ?? null,
      visitsUsed: visits,
      createdAt: m.createdAt,
    };
  };

  const currentMembership = (clientId: number): MembershipRow | null => {
    const ms = membershipsByClient.get(clientId) ?? [];
    const active = ms.filter((m) => status(m) === 'active').sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
    if (active) return active;
    const upcoming = ms.filter((m) => status(m) === 'upcoming').sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
    if (upcoming) return upcoming;
    return [...ms].sort((a, b) => b.endDate.localeCompare(a.endDate))[0] ?? null;
  };

  const clientStatus = (clientId: number): T.ClientStatus => {
    const m = currentMembership(clientId);
    return m ? status(m) : 'none';
  };

  const client = (c: ClientRow): T.Client => {
    const g = c.groupId ? groups.get(c.groupId) : undefined;
    const m = currentMembership(c.id);
    const mm = m ? membership(m) : null;
    return {
      id: c.id,
      fullName: c.fullName,
      phone: c.phone,
      gender: c.gender,
      birthDate: c.birthDate,
      groupId: c.groupId,
      groupName: g?.name ?? null,
      groupColor: g?.color ?? null,
      note: c.note,
      createdAt: c.createdAt,
      status: mm?.status ?? 'none',
      currentMembership: mm && {
        id: mm.id,
        planName: mm.planName,
        planColor: mm.planColor,
        startDate: mm.startDate,
        endDate: mm.endDate,
        daysLeft: mm.daysLeft,
        totalDays: mm.totalDays,
        status: mm.status,
      },
      debt: debtByClient.get(c.id) ?? 0,
    };
  };

  const payment = (p: PaymentRow): T.Payment => {
    const m = p.membershipId ? db.memberships.find((x) => x.id === p.membershipId) : undefined;
    return {
      id: p.id,
      clientId: p.clientId,
      clientName: clients.get(p.clientId)?.fullName ?? "O'chirilgan mijoz",
      membershipId: p.membershipId,
      planName: m ? (plans.get(m.planId)?.name ?? null) : null,
      amount: p.amount,
      method: p.method,
      status: p.status,
      paidOn: p.paidOn,
      note: p.note,
      createdById: p.createdById,
      createdByName: p.createdById ? (users.get(p.createdById)?.fullName ?? null) : null,
      createdAt: p.createdAt,
    };
  };

  const session = (c: ClassRow): T.ClassSession => {
    const g = c.groupId ? groups.get(c.groupId) : undefined;
    const marks = attendanceByClass.get(c.id) ?? [];
    return {
      id: c.id,
      title: c.title,
      date: c.date,
      startTime: c.startTime,
      endTime: c.endTime,
      groupId: c.groupId,
      groupName: g?.name ?? null,
      groupColor: g?.color ?? null,
      coachId: c.coachId,
      coachName: users.get(c.coachId)?.fullName ?? '—',
      room: c.room,
      capacity: c.capacity,
      rosterSize: c.groupId ? (groupSize.get(c.groupId) ?? 0) : marks.length,
      markedCount: marks.length,
      presentCount: marks.filter((s) => s !== 'absent').length,
    };
  };

  const attendanceRecord = (a: MockDB['attendance'][number]): T.AttendanceRecord => {
    const c = classes.get(a.classId);
    return {
      id: a.id,
      classId: a.classId,
      classTitle: c?.title ?? '—',
      date: c?.date ?? '',
      startTime: c?.startTime ?? '',
      clientId: a.clientId,
      clientName: clients.get(a.clientId)?.fullName ?? '—',
      status: a.status,
      markedByName: a.markedById ? (users.get(a.markedById)?.fullName ?? null) : null,
      markedAt: a.markedAt,
    };
  };

  const group = (g: MockDB['groups'][number]): T.Group => ({
    id: g.id,
    name: g.name,
    description: g.description,
    color: g.color,
    coachId: g.coachId,
    coachName: g.coachId ? (users.get(g.coachId)?.fullName ?? null) : null,
    clientCount: groupSize.get(g.id) ?? 0,
    createdAt: g.createdAt,
  });

  const plan = (p: MockDB['plans'][number]): T.Plan => {
    const ms = db.memberships.filter((m) => m.planId === p.id);
    return { ...p, soldCount: ms.length, activeCount: ms.filter((m) => status(m) === 'active').length };
  };

  /** Mashg'ulotlar oralig'idagi davomat foizi (keldi + kechikdi) */
  const attendanceRate = (classIds: Set<number>) => {
    let total = 0;
    let came = 0;
    for (const a of db.attendance) {
      if (!classIds.has(a.classId)) continue;
      total++;
      if (a.status !== 'absent') came++;
    }
    return { rate: pct(came, total), total, came };
  };

  return {
    today,
    users,
    clients,
    groups,
    plans,
    classes,
    attendanceByClient,
    membershipsByClient,
    status,
    membership,
    currentMembership,
    clientStatus,
    client,
    payment,
    session,
    attendanceRecord,
    group,
    plan,
    attendanceRate,
  };
}

type Ix = ReturnType<typeof indexes>;

function toUser(u: UserRow): T.User {
  const { password: _password, ...rest } = u;
  return rest;
}

/* ════════════════════ Mock API ════════════════════ */

export function createMockApi(opts: ApiOptions): Api {
  interface Ctx {
    db: MockDB;
    me: UserRow;
    ix: Ix;
  }

  const currentUser = (db: MockDB): UserRow => {
    const token = opts.getToken();
    const id = Number(token?.split('.')[1]);
    const u = db.users.find((x) => x.id === id && x.isActive);
    if (!u) {
      if (token) opts.onUnauthorized();
      throw new ApiError(401, 'Sessiya tugagan. Qaytadan kiring.');
    }
    return u;
  };

  /** So'rov o'rami: kechikish, autentifikatsiya, ruxsat, (mutatsiyada) saqlash va nusxa qaytarish */
  const call = <A extends unknown[], R>(perm: T.Permission | null, mutate: boolean, fn: (ctx: Ctx, ...args: A) => R) =>
    async (...args: A): Promise<R> => {
      await delay();
      const db = getDB();
      const me = currentUser(db);
      if (perm && !can(me.role, perm)) throw new ApiError(403, "Bu amal uchun ruxsat yo'q");
      const result = fn({ db, me, ix: indexes(db) }, ...args);
      if (mutate) saveDB();
      return clone(result);
    };
  const query = <A extends unknown[], R>(perm: T.Permission | null, fn: (ctx: Ctx, ...args: A) => R) => call(perm, false, fn);
  const mutation = <A extends unknown[], R>(perm: T.Permission | null, fn: (ctx: Ctx, ...args: A) => R) => call(perm, true, fn);

  const audit = (db: MockDB, me: UserRow | null, action: T.AuditAction, entity: T.AuditEntity, entityId: number | null, summary: string) => {
    db.audit.push({ id: nextId(db.audit), userId: me?.id ?? null, action, entity, entityId, summary, at: nowISO() });
  };

  const findClient = (db: MockDB, id: number) => db.clients.find((c) => c.id === id) ?? (() => { throw notFound('Mijoz'); })();
  const findClass = (db: MockDB, id: number) => db.classes.find((c) => c.id === id) ?? (() => { throw notFound("Mashg'ulot"); })();

  /** Murabbiy faqat o'ziga biriktirilgan mashg'ulot bilan ishlay oladi */
  const ownClass = (ctx: Ctx, id: number) => {
    const c = findClass(ctx.db, id);
    if (ctx.me.role === 'coach' && c.coachId !== ctx.me.id) throw new ApiError(403, "Bu mashg'ulot sizga biriktirilmagan");
    return c;
  };

  const buildRoster = (ctx: Ctx, c: ClassRow): T.Roster => {
    const marks = new Map(ctx.db.attendance.filter((a) => a.classId === c.id).map((a) => [a.clientId, a.status]));
    const ids = new Set<number>(marks.keys());
    if (c.groupId) for (const cl of ctx.db.clients) if (cl.groupId === c.groupId) ids.add(cl.id);
    const entries = [...ids]
      .map((id) => ctx.ix.clients.get(id))
      .filter((cl): cl is ClientRow => !!cl)
      .sort((a, b) => a.fullName.localeCompare(b.fullName))
      .map((cl) => ({
        clientId: cl.id,
        fullName: cl.fullName,
        phone: cl.phone,
        status: marks.get(cl.id) ?? null,
        membershipStatus: ctx.ix.clientStatus(cl.id),
      }));
    return { session: ctx.ix.session(c), entries, editable: c.date <= ctx.ix.today };
  };

  const classConflicts = (db: MockDB, ix: Ix, input: T.ClassInput, date: string, ignoreId?: number) => {
    const out: string[] = [];
    for (const c of db.classes) {
      if (c.id === ignoreId || c.date !== date || !(c.startTime < input.endTime && c.endTime > input.startTime)) continue;
      const when = `${date} ${c.startTime}–${c.endTime}`;
      if (c.coachId === input.coachId) out.push(`Murabbiy band: «${c.title}» (${when})`);
      else if (input.room && c.room === input.room) out.push(`${c.room} band: «${c.title}» (${when})`);
      else if (input.groupId && c.groupId === input.groupId) out.push(`${ix.groups.get(c.groupId)?.name} guruhida boshqa mashg'ulot: «${c.title}» (${when})`);
    }
    return out;
  };

  const ensureCoach = (db: MockDB, coachId: number) => {
    const u = db.users.find((x) => x.id === coachId);
    if (!u || u.role !== 'coach' || !u.isActive) throw new ApiError(422, 'Murabbiy topilmadi yoki faol emas', { issues: [{ path: ['coachId'], message: 'Murabbiyni tanlang' }] });
  };

  const checkClientLink = (db: MockDB, input: { role: T.Role; clientId: number | null }, selfId?: number) => {
    if (input.role !== 'client') return null;
    findClient(db, input.clientId!);
    if (db.users.some((u) => u.clientId === input.clientId && u.id !== selfId))
      throw new ApiError(409, 'Bu mijozga allaqachon akkaunt biriktirilgan', { issues: [{ path: ['clientId'], message: 'Akkaunt allaqachon mavjud' }] });
    return input.clientId;
  };

  return {
    /* ─────────── Auth ─────────── */
    auth: {
      async login(input) {
        await delay();
        const db = getDB();
        const { username, password } = validate(loginSchema, input);
        const key = username.toLowerCase();
        const fail = db.loginFails[key];
        if (fail && fail.count >= LOCK_ATTEMPTS && Date.now() < fail.until) {
          const min = Math.ceil((fail.until - Date.now()) / 60000);
          throw new ApiError(429, `Ko'p marta xato kiritildi. Hisob ${min} daqiqaga bloklangan.`);
        }
        const u = db.users.find((x) => x.username === key);
        if (!u || u.password !== password) {
          const f = fail && Date.now() < fail.until ? fail : { count: 0, until: 0 };
          f.count++;
          f.until = Date.now() + LOCK_MS;
          db.loginFails[key] = f;
          saveDB();
          const left = LOCK_ATTEMPTS - f.count;
          throw new ApiError(401, left > 0 ? `Login yoki parol noto'g'ri. Yana ${left} ta urinish qoldi.` : "Hisob 15 daqiqaga bloklandi.");
        }
        if (!u.isActive) throw new ApiError(403, "Hisob o'chirilgan. Administratorga murojaat qiling.");
        delete db.loginFails[key];
        u.lastLoginAt = nowISO();
        audit(db, u, 'login', 'session', null, 'Tizimga kirdi');
        saveDB();
        return { token: `mock.${u.id}.${Math.random().toString(36).slice(2)}`, user: toUser(u) };
      },
      me: query(null, ({ me }) => toUser(me)),
      changePassword: mutation(null, ({ db, me }, input: T.ChangePasswordInput) => {
        const v = validate(changePasswordSchema, input);
        if (v.currentPassword !== me.password) throw new ApiError(422, "Joriy parol noto'g'ri", { issues: [{ path: ['currentPassword'], message: "Joriy parol noto'g'ri" }] });
        me.password = v.newPassword;
        audit(db, me, 'update', 'user', me.id, "Parolini o'zgartirdi");
      }),
    },

    /* ─────────── Dashboard ─────────── */
    dashboard: {
      summary: query('reports.view', ({ db, ix }) => {
        const t = ix.today;
        const dayOfMonth = Number(t.slice(8, 10));
        const monthStart = startOfMonth(t);
        const prevStart = addMonths(monthStart, -1);
        const prevSameDay = addDays(prevStart, Math.min(dayOfMonth, Number(endOfMonth(prevStart).slice(8, 10))) - 1);

        const activeOn = (d: string) => new Set(db.memberships.filter((m) => m.startDate <= d && m.endDate >= d).map((m) => m.clientId)).size;
        const paidBetween = (a: string, b: string) => sum(db.payments.filter((p) => p.status === 'paid' && p.paidOn >= a && p.paidOn <= b).map((p) => p.amount));
        const newBetween = (a: string, b: string) => db.clients.filter((c) => c.createdAt.slice(0, 10) >= a && c.createdAt.slice(0, 10) <= b).length;

        const revenueMonth = paidBetween(monthStart, t);
        const revenuePrev = paidBetween(prevStart, prevSameDay);
        const pending = db.payments.filter((p) => p.status === 'pending');
        const recentClassIds = new Set(db.classes.filter((c) => c.date >= addDays(t, -30) && c.date < t).map((c) => c.id));

        const revenueTrend = Array.from({ length: 6 }, (_, i) => {
          const m = monthKey(addMonths(monthStart, i - 5));
          const ps = db.payments.filter((p) => monthKey(p.paidOn) === m);
          return { month: m, paid: sum(ps.filter((p) => p.status === 'paid').map((p) => p.amount)), pending: sum(ps.filter((p) => p.status === 'pending').map((p) => p.amount)) };
        });

        const breakdown = new Map<T.ClientStatus, number>([['active', 0], ['upcoming', 0], ['expired', 0], ['none', 0]]);
        for (const c of db.clients) {
          const s = ix.clientStatus(c.id);
          breakdown.set(s, (breakdown.get(s) ?? 0) + 1);
        }

        const hasUpcoming = (clientId: number) => (ix.membershipsByClient.get(clientId) ?? []).some((m) => ix.status(m) === 'upcoming');
        const expiringSoon = db.memberships
          .filter((m) => ix.status(m) === 'active' && m.endDate <= addDays(t, 7) && !hasUpcoming(m.clientId))
          .sort((a, b) => a.endDate.localeCompare(b.endDate))
          .slice(0, 8)
          .map(ix.membership);

        return {
          kpis: {
            activeMembers: activeOn(t),
            activeMembersDelta: activeOn(t) - activeOn(addDays(t, -30)),
            revenueMonth,
            revenueMonthDeltaPct: revenuePrev ? Math.round(((revenueMonth - revenuePrev) / revenuePrev) * 100) : null,
            newClientsMonth: newBetween(monthStart, t),
            newClientsDelta: newBetween(monthStart, t) - newBetween(prevStart, prevSameDay),
            attendanceRate30d: ix.attendanceRate(recentClassIds).rate,
            pendingAmount: sum(pending.map((p) => p.amount)),
            pendingCount: pending.length,
          },
          revenueTrend,
          statusBreakdown: [...breakdown].map(([status, count]) => ({ status, count })),
          todayClasses: db.classes.filter((c) => c.date === t).sort((a, b) => a.startTime.localeCompare(b.startTime)).map(ix.session),
          expiringSoon,
          recentPayments: [...db.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map(ix.payment),
        } satisfies T.DashboardSummary;
      }),
      coach: query('attendance.mark', ({ db, me, ix }) => {
        const t = ix.today;
        const mine = db.classes.filter((c) => me.role === 'admin' || c.coachId === me.id);
        const byTime = (a: ClassRow, b: ClassRow) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
        const week = startOfWeek(t);
        const past30 = new Set(mine.filter((c) => c.date >= addDays(t, -30) && c.date < t).map((c) => c.id));
        const groupIds = new Set(mine.map((c) => c.groupId).filter((g): g is number => g !== null));
        const trend = mine
          .filter((c) => c.date < t && c.groupId)
          .sort(byTime)
          .slice(-14)
          .map((c) => ({ date: c.date, title: c.title, rate: ix.attendanceRate(new Set([c.id])).rate }));
        return {
          todayClasses: mine.filter((c) => c.date === t).sort(byTime).map(ix.session),
          upcomingClasses: mine.filter((c) => c.date > t && c.date <= addDays(t, 7)).sort(byTime).slice(0, 8).map(ix.session),
          unmarkedClasses: mine
            .filter((c) => c.date < t && c.date >= addDays(t, -14) && c.groupId && !db.attendance.some((a) => a.classId === c.id))
            .sort(byTime)
            .map(ix.session),
          weekClassCount: mine.filter((c) => c.date >= week && c.date <= addDays(week, 6)).length,
          groups: db.groups.filter((g) => groupIds.has(g.id) || g.coachId === me.id).map(ix.group),
          attendanceRate30d: ix.attendanceRate(past30).rate,
          attendanceTrend: trend,
        } satisfies T.CoachDashboard;
      }),
    },

    /* ─────────── Mijozlar ─────────── */
    clients: {
      list: query('clients.view', ({ db, ix }, q: T.ClientQuery) => {
        const s = q.search?.trim().toLowerCase();
        const digits = s?.replace(/\D/g, '');
        const rows = db.clients
          .filter((c) => {
            if (q.groupId && c.groupId !== q.groupId) return false;
            if (s && !c.fullName.toLowerCase().includes(s) && !(digits && c.phone.replace(/\D/g, '').includes(digits))) return false;
            return true;
          })
          .map(ix.client)
          .filter((c) => !q.status || c.status === q.status)
          .sort(q.sort === 'recent' ? (a, b) => b.createdAt.localeCompare(a.createdAt) : (a, b) => a.fullName.localeCompare(b.fullName));
        return paginate(rows, q.page, q.pageSize);
      }),
      get: query('clients.view', ({ db, ix }, id: number) => {
        const c = findClient(db, id);
        const t = ix.today;
        const att = (ix.attendanceByClient.get(id) ?? [])
          .map(ix.attendanceRecord)
          .sort((a, b) => b.date.localeCompare(a.date));
        const last30 = att.filter((a) => a.date >= addDays(t, -30));
        const payments = db.payments.filter((p) => p.clientId === id).map(ix.payment).sort((a, b) => b.paidOn.localeCompare(a.paidOn) || b.id - a.id);
        return {
          ...ix.client(c),
          memberships: (ix.membershipsByClient.get(id) ?? []).map(ix.membership).sort((a, b) => b.startDate.localeCompare(a.startDate)),
          payments,
          attendance: att.slice(0, 60),
          stats: {
            visits30d: last30.filter((a) => a.status !== 'absent').length,
            attendanceRate: pct(att.filter((a) => a.status !== 'absent').length, att.length),
            totalPaid: sum(payments.filter((p) => p.status === 'paid').map((p) => p.amount)),
          },
        } satisfies T.ClientDetail;
      }),
      create: mutation('clients.manage', ({ db, me }, input: T.ClientInput) => {
        const v = validate(clientInputSchema, input);
        if (db.clients.some((c) => c.phone === v.phone)) throw new ApiError(409, 'Bu telefon raqamli mijoz allaqachon mavjud', { issues: [{ path: ['phone'], message: 'Raqam band' }] });
        if (v.groupId && !db.groups.some((g) => g.id === v.groupId)) throw notFound('Guruh');
        const row: ClientRow = { id: nextId(db.clients), ...v, createdAt: nowISO() };
        db.clients.push(row);
        audit(db, me, 'create', 'client', row.id, row.fullName);
        return indexes(db).client(row);
      }),
      update: mutation('clients.manage', ({ db, me }, id: number, input: T.ClientInput) => {
        const c = findClient(db, id);
        const v = validate(clientInputSchema, input);
        if (db.clients.some((x) => x.phone === v.phone && x.id !== id)) throw new ApiError(409, 'Bu telefon raqamli boshqa mijoz mavjud', { issues: [{ path: ['phone'], message: 'Raqam band' }] });
        Object.assign(c, v);
        audit(db, me, 'update', 'client', id, c.fullName);
        return indexes(db).client(c);
      }),
      remove: mutation('clients.manage', ({ db, me }, id: number) => {
        const c = findClient(db, id);
        if (db.payments.some((p) => p.clientId === id)) throw new ApiError(409, "To'lovlari mavjud mijozni o'chirib bo'lmaydi — moliyaviy tarix saqlanishi shart.");
        if (db.users.some((u) => u.clientId === id)) throw new ApiError(409, "Mijozga akkaunt biriktirilgan. Avval akkauntni o'chiring.");
        db.memberships = db.memberships.filter((m) => m.clientId !== id);
        db.attendance = db.attendance.filter((a) => a.clientId !== id);
        db.clients = db.clients.filter((x) => x.id !== id);
        audit(db, me, 'delete', 'client', id, c.fullName);
      }),
    },

    /* ─────────── Abonementlar ─────────── */
    memberships: {
      list: query('memberships.view', ({ db, ix }, q: T.MembershipQuery) => {
        const s = q.search?.trim().toLowerCase();
        const rows = db.memberships
          .filter((m) => (!q.planId || m.planId === q.planId) && (!q.status || ix.status(m) === q.status))
          .filter((m) => !s || (ix.clients.get(m.clientId)?.fullName.toLowerCase().includes(s) ?? false))
          .sort((a, b) => b.startDate.localeCompare(a.startDate) || b.id - a.id)
          .map(ix.membership);
        return paginate(rows, q.page, q.pageSize);
      }),
      create: mutation('memberships.manage', ({ db, me, ix }, input: T.MembershipInput) => {
        const v = validate(membershipInputSchema, input);
        const client = findClient(db, v.clientId);
        const plan = db.plans.find((p) => p.id === v.planId);
        if (!plan) throw notFound('Tarif');
        if (!plan.isActive) throw new ApiError(422, 'Bu tarif sotuvda emas');
        const overlap = db.memberships.find((m) => m.clientId === v.clientId && m.startDate <= v.endDate && m.endDate >= v.startDate);
        if (overlap)
          throw new ApiError(409, `Bu davrda mijozning boshqa abonementi bor (${overlap.startDate} — ${overlap.endDate}). Yangisini ${addDays(overlap.endDate, 1)} dan boshlang.`, {
            issues: [{ path: ['startDate'], message: 'Mavjud abonement bilan ustma-ust' }],
          });
        const row: MembershipRow = { id: nextId(db.memberships), clientId: v.clientId, planId: v.planId, startDate: v.startDate, endDate: v.endDate, price: v.price, createdAt: nowISO() };
        db.memberships.push(row);
        audit(db, me, 'create', 'membership', row.id, `${client.fullName} — ${plan.name}`);
        if (v.recordPayment && v.price > 0) {
          const p: PaymentRow = { id: nextId(db.payments), clientId: v.clientId, membershipId: row.id, amount: v.price, method: v.paymentMethod, status: 'paid', paidOn: ix.today, note: null, createdById: me.id, createdAt: nowISO() };
          db.payments.push(p);
          audit(db, me, 'create', 'payment', p.id, `${client.fullName} — ${money(p.amount)}`);
        }
        return indexes(db).membership(row);
      }),
      remove: mutation('memberships.manage', ({ db, me, ix }, id: number) => {
        const m = db.memberships.find((x) => x.id === id);
        if (!m) throw notFound('Abonement');
        if (db.payments.some((p) => p.membershipId === id && p.status === 'paid')) throw new ApiError(409, "To'langan abonementni o'chirib bo'lmaydi. Avval to'lovni bekor qiling.");
        db.payments = db.payments.filter((p) => p.membershipId !== id);
        db.memberships = db.memberships.filter((x) => x.id !== id);
        audit(db, me, 'delete', 'membership', id, `${ix.clients.get(m.clientId)?.fullName} — ${ix.plans.get(m.planId)?.name}`);
      }),
    },

    /* ─────────── Tariflar ─────────── */
    plans: {
      list: query('catalog.view', ({ db, ix }) => db.plans.map(ix.plan).sort((a, b) => a.durationDays - b.durationDays || a.price - b.price)),
      create: mutation('catalog.manage', ({ db, me }, input: T.PlanInput) => {
        const v = validate(planInputSchema, input);
        if (db.plans.some((p) => p.name.toLowerCase() === v.name.toLowerCase())) throw new ApiError(409, 'Bu nomdagi tarif mavjud', { issues: [{ path: ['name'], message: 'Nom band' }] });
        const row = { id: nextId(db.plans), ...v };
        db.plans.push(row);
        audit(db, me, 'create', 'plan', row.id, row.name);
        return indexes(db).plan(row);
      }),
      update: mutation('catalog.manage', ({ db, me }, id: number, input: T.PlanInput) => {
        const p = db.plans.find((x) => x.id === id);
        if (!p) throw notFound('Tarif');
        const v = validate(planInputSchema, input);
        if (db.plans.some((x) => x.id !== id && x.name.toLowerCase() === v.name.toLowerCase())) throw new ApiError(409, 'Bu nomdagi tarif mavjud', { issues: [{ path: ['name'], message: 'Nom band' }] });
        Object.assign(p, v);
        audit(db, me, 'update', 'plan', id, p.name);
        return indexes(db).plan(p);
      }),
      remove: mutation('catalog.manage', ({ db, me }, id: number) => {
        const p = db.plans.find((x) => x.id === id);
        if (!p) throw notFound('Tarif');
        if (db.memberships.some((m) => m.planId === id)) throw new ApiError(409, "Bu tarif bo'yicha abonementlar sotilgan. O'chirish o'rniga nofaol qiling.");
        db.plans = db.plans.filter((x) => x.id !== id);
        audit(db, me, 'delete', 'plan', id, p.name);
      }),
    },

    /* ─────────── Guruhlar ─────────── */
    groups: {
      list: query('catalog.view', ({ db, ix }) => db.groups.map(ix.group).sort((a, b) => a.name.localeCompare(b.name))),
      create: mutation('catalog.manage', ({ db, me }, input: T.GroupInput) => {
        const v = validate(groupInputSchema, input);
        if (v.coachId) ensureCoach(db, v.coachId);
        if (db.groups.some((g) => g.name.toLowerCase() === v.name.toLowerCase())) throw new ApiError(409, 'Bu nomdagi guruh mavjud', { issues: [{ path: ['name'], message: 'Nom band' }] });
        const row = { id: nextId(db.groups), ...v, createdAt: nowISO() };
        db.groups.push(row);
        audit(db, me, 'create', 'group', row.id, row.name);
        return indexes(db).group(row);
      }),
      update: mutation('catalog.manage', ({ db, me }, id: number, input: T.GroupInput) => {
        const g = db.groups.find((x) => x.id === id);
        if (!g) throw notFound('Guruh');
        const v = validate(groupInputSchema, input);
        if (v.coachId) ensureCoach(db, v.coachId);
        if (db.groups.some((x) => x.id !== id && x.name.toLowerCase() === v.name.toLowerCase())) throw new ApiError(409, 'Bu nomdagi guruh mavjud', { issues: [{ path: ['name'], message: 'Nom band' }] });
        Object.assign(g, v);
        audit(db, me, 'update', 'group', id, g.name);
        return indexes(db).group(g);
      }),
      remove: mutation('catalog.manage', ({ db, me }, id: number) => {
        const g = db.groups.find((x) => x.id === id);
        if (!g) throw notFound('Guruh');
        const n = db.clients.filter((c) => c.groupId === id).length;
        if (n) throw new ApiError(409, `Guruhda ${n} ta mijoz bor. Avval ularni boshqa guruhga o'tkazing.`);
        if (db.classes.some((c) => c.groupId === id && c.date >= todayISO())) throw new ApiError(409, "Guruhning rejalashtirilgan mashg'ulotlari bor.");
        db.groups = db.groups.filter((x) => x.id !== id);
        db.classes.forEach((c) => c.groupId === id && (c.groupId = null));
        audit(db, me, 'delete', 'group', id, g.name);
      }),
    },

    /* ─────────── Jadval va davomat ─────────── */
    classes: {
      list: query('schedule.view', ({ db, me, ix }, q: T.ClassQuery) => {
        let groupId = q.groupId;
        let coachId = q.coachId;
        if (me.role === 'coach') coachId = me.id;
        if (me.role === 'client') {
          const c = me.clientId ? ix.clients.get(me.clientId) : undefined;
          if (!c?.groupId) return [];
          groupId = c.groupId;
        }
        return db.classes
          .filter((c) => c.date >= q.from && c.date <= q.to && (!groupId || c.groupId === groupId) && (!coachId || c.coachId === coachId))
          .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
          .map(ix.session);
      }),
      create: mutation('schedule.manage', ({ db, me, ix }, input: T.ClassInput) => {
        const v = validate(classInputSchema, input);
        ensureCoach(db, v.coachId);
        if (v.groupId && !ix.groups.get(v.groupId)) throw notFound('Guruh');
        const dates = Array.from({ length: v.repeatWeeks + 1 }, (_, i) => addDays(v.date, i * 7));
        const conflicts = dates.flatMap((d) => classConflicts(db, ix, v, d));
        if (conflicts.length && !v.force) throw new ApiError(409, "Jadvalda to'qnashuv bor", { conflict: true, conflicts });
        let id = nextId(db.classes);
        const rows: ClassRow[] = dates.map((date) => ({ id: id++, title: v.title, date, startTime: v.startTime, endTime: v.endTime, groupId: v.groupId, coachId: v.coachId, room: v.room, capacity: v.capacity }));
        db.classes.push(...rows);
        audit(db, me, 'create', 'class', rows[0]!.id, rows.length > 1 ? `${v.title} — ${rows.length} ta (har hafta)` : `${v.title} — ${v.date} ${v.startTime}`);
        const ix2 = indexes(db);
        return rows.map(ix2.session);
      }),
      update: mutation('schedule.manage', ({ db, me, ix }, id: number, input: T.ClassInput) => {
        const c = findClass(db, id);
        const v = validate(classInputSchema, input);
        ensureCoach(db, v.coachId);
        const conflicts = classConflicts(db, ix, v, v.date, id);
        if (conflicts.length && !v.force) throw new ApiError(409, "Jadvalda to'qnashuv bor", { conflict: true, conflicts });
        Object.assign(c, { title: v.title, date: v.date, startTime: v.startTime, endTime: v.endTime, groupId: v.groupId, coachId: v.coachId, room: v.room, capacity: v.capacity });
        audit(db, me, 'update', 'class', id, `${c.title} — ${c.date} ${c.startTime}`);
        return indexes(db).session(c);
      }),
      remove: mutation('schedule.manage', ({ db, me }, id: number) => {
        const c = findClass(db, id);
        db.attendance = db.attendance.filter((a) => a.classId !== id);
        db.classes = db.classes.filter((x) => x.id !== id);
        audit(db, me, 'delete', 'class', id, `${c.title} — ${c.date} ${c.startTime}`);
      }),
      roster: query('attendance.mark', (ctx, id: number) => buildRoster(ctx, ownClass(ctx, id))),
      saveAttendance: mutation('attendance.mark', (ctx, id: number, input: T.AttendanceInput) => {
        const c = ownClass(ctx, id);
        if (c.date > ctx.ix.today) throw new ApiError(422, "Kelajakdagi mashg'ulot uchun davomat belgilab bo'lmaydi");
        const v = validate(attendanceInputSchema, input);
        const allowed = new Set(buildRoster(ctx, c).entries.map((e) => e.clientId));
        const { db, me } = ctx;
        let changed = 0;
        for (const r of v.records) {
          if (!allowed.has(r.clientId)) continue;
          const existing = db.attendance.find((a) => a.classId === id && a.clientId === r.clientId);
          if (r.status === null) {
            if (existing) {
              db.attendance = db.attendance.filter((a) => a !== existing);
              changed++;
            }
          } else if (existing) {
            if (existing.status !== r.status) {
              Object.assign(existing, { status: r.status, markedById: me.id, markedAt: nowISO() });
              changed++;
            }
          } else {
            db.attendance.push({ id: nextId(db.attendance), classId: id, clientId: r.clientId, status: r.status, markedById: me.id, markedAt: nowISO() });
            changed++;
          }
        }
        if (changed) audit(db, me, 'attendance', 'class', id, `${c.title} (${c.date}) — ${changed} ta belgi`);
        return buildRoster({ ...ctx, ix: indexes(db) }, c);
      }),
    },

    /* ─────────── To'lovlar ─────────── */
    payments: {
      list: query('payments.view', ({ db, ix }, q: T.PaymentQuery) => {
        const s = q.search?.trim().toLowerCase();
        const rows = db.payments
          .filter(
            (p) =>
              (!q.from || p.paidOn >= q.from) &&
              (!q.to || p.paidOn <= q.to) &&
              (!q.status || p.status === q.status) &&
              (!q.method || p.method === q.method) &&
              (!q.clientId || p.clientId === q.clientId) &&
              (!s || (ix.clients.get(p.clientId)?.fullName.toLowerCase().includes(s) ?? false)),
          )
          .sort((a, b) => b.paidOn.localeCompare(a.paidOn) || b.id - a.id);
        const paid = sum(rows.filter((p) => p.status === 'paid').map((p) => p.amount));
        const pending = sum(rows.filter((p) => p.status === 'pending').map((p) => p.amount));
        const page = paginate(rows, q.page, q.pageSize);
        return { ...page, items: page.items.map(ix.payment), totals: { paid, pending, count: rows.length } } satisfies T.PaymentList;
      }),
      create: mutation('payments.manage', ({ db, me }, input: T.PaymentInput) => {
        const v = validate(paymentInputSchema, input);
        const client = findClient(db, v.clientId);
        if (v.membershipId && !db.memberships.some((m) => m.id === v.membershipId && m.clientId === v.clientId)) throw new ApiError(422, 'Abonement bu mijozga tegishli emas');
        if (v.paidOn > todayISO()) throw new ApiError(422, "To'lov sanasi kelajakda bo'lishi mumkin emas", { issues: [{ path: ['paidOn'], message: 'Kelajak sanasi' }] });
        const row: PaymentRow = { id: nextId(db.payments), ...v, createdById: me.id, createdAt: nowISO() };
        db.payments.push(row);
        audit(db, me, 'create', 'payment', row.id, `${client.fullName} — ${money(row.amount)}`);
        return indexes(db).payment(row);
      }),
      markPaid: mutation('payments.manage', ({ db, me, ix }, id: number) => {
        const p = db.payments.find((x) => x.id === id);
        if (!p) throw notFound("To'lov");
        p.status = 'paid';
        p.paidOn = ix.today;
        audit(db, me, 'update', 'payment', id, `${ix.clients.get(p.clientId)?.fullName} — to'langan deb belgilandi`);
        return indexes(db).payment(p);
      }),
      remove: mutation('payments.manage', ({ db, me, ix }, id: number) => {
        const p = db.payments.find((x) => x.id === id);
        if (!p) throw notFound("To'lov");
        db.payments = db.payments.filter((x) => x.id !== id);
        audit(db, me, 'delete', 'payment', id, `${ix.clients.get(p.clientId)?.fullName} — ${money(p.amount)}`);
      }),
    },

    /* ─────────── Hisobotlar ─────────── */
    reports: {
      overview: query('reports.view', ({ db, ix }, range: T.DateRange) => {
        const t = ix.today;
        const from = range.from ?? db.payments.reduce((m, p) => (p.paidOn < m ? p.paidOn : m), t);
        const to = range.to ?? t;
        const inRange = (d: string) => d >= from && d <= to;

        const ps = db.payments.filter((p) => inRange(p.paidOn));
        const paid = ps.filter((p) => p.status === 'paid');
        const months: string[] = [];
        for (let m = startOfMonth(from); m <= to; m = addMonths(m, 1)) months.push(monthKey(m));

        const byPlan = new Map<string, { planName: string; color: string; amount: number; count: number }>();
        for (const p of paid) {
          const m = p.membershipId ? db.memberships.find((x) => x.id === p.membershipId) : undefined;
          const plan = m ? ix.plans.get(m.planId) : undefined;
          const k = plan?.name ?? 'Boshqa';
          const e = byPlan.get(k) ?? { planName: k, color: plan?.color ?? '#64748b', amount: 0, count: 0 };
          e.amount += p.amount;
          e.count++;
          byPlan.set(k, e);
        }

        const classIds = new Set(db.classes.filter((c) => inRange(c.date)).map((c) => c.id));
        const marks = db.attendance.filter((a) => classIds.has(a.classId));
        const weekday = Array.from({ length: 7 }, (_, i) => ({ weekday: i, present: 0, late: 0, absent: 0 }));
        const byGroup = new Map<number, { present: number; total: number }>();
        const visits = new Map<number, number>();
        for (const a of marks) {
          const c = ix.classes.get(a.classId)!;
          weekday[weekdayIndex(c.date)]![a.status]++;
          if (c.groupId) {
            const g = byGroup.get(c.groupId) ?? { present: 0, total: 0 };
            g.total++;
            if (a.status !== 'absent') g.present++;
            byGroup.set(c.groupId, g);
          }
          if (a.status !== 'absent') visits.set(a.clientId, (visits.get(a.clientId) ?? 0) + 1);
        }

        const breakdown = new Map<T.ClientStatus, number>([['active', 0], ['upcoming', 0], ['expired', 0], ['none', 0]]);
        for (const c of db.clients) {
          const s = ix.clientStatus(c.id);
          breakdown.set(s, (breakdown.get(s) ?? 0) + 1);
        }

        return {
          range: { from, to },
          revenue: {
            total: sum(paid.map((p) => p.amount)),
            pending: sum(ps.filter((p) => p.status === 'pending').map((p) => p.amount)),
            count: paid.length,
            averageCheck: paid.length ? Math.round(sum(paid.map((p) => p.amount)) / paid.length) : 0,
            byMonth: months.map((m) => {
              const mp = ps.filter((p) => monthKey(p.paidOn) === m);
              return { month: m, paid: sum(mp.filter((p) => p.status === 'paid').map((p) => p.amount)), pending: sum(mp.filter((p) => p.status === 'pending').map((p) => p.amount)) };
            }),
            byMethod: (['cash', 'card', 'transfer'] as const).map((method) => {
              const mp = paid.filter((p) => p.method === method);
              return { method, amount: sum(mp.map((p) => p.amount)), count: mp.length };
            }),
            byPlan: [...byPlan.values()].sort((a, b) => b.amount - a.amount),
          },
          clients: {
            total: db.clients.length,
            newInRange: db.clients.filter((c) => inRange(c.createdAt.slice(0, 10))).length,
            byMonth: months.map((m) => ({ month: m, count: db.clients.filter((c) => monthKey(c.createdAt.slice(0, 10)) === m).length })),
            statusBreakdown: [...breakdown].map(([status, count]) => ({ status, count })),
          },
          memberships: { soldInRange: db.memberships.filter((m) => inRange(m.createdAt.slice(0, 10))).length },
          attendance: {
            rate: pct(marks.filter((a) => a.status !== 'absent').length, marks.length),
            totalMarks: marks.length,
            byGroup: [...byGroup]
              .map(([gid, g]) => ({ groupName: ix.groups.get(gid)?.name ?? '—', color: ix.groups.get(gid)?.color ?? '#64748b', rate: pct(g.present, g.total), present: g.present, total: g.total }))
              .sort((a, b) => b.rate - a.rate),
            byWeekday: weekday,
            topClients: [...visits]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 8)
              .map(([clientId, n]) => ({ clientId, clientName: ix.clients.get(clientId)?.fullName ?? '—', visits: n })),
          },
        } satisfies T.ReportsOverview;
      }),
    },

    /* ─────────── Xodimlar ─────────── */
    users: {
      list: query('staff.manage', ({ db }) => db.users.map(toUser).sort((a, b) => a.role.localeCompare(b.role) || a.fullName.localeCompare(b.fullName))),
      coaches: query('staff.view', ({ db }) => db.users.filter((u) => u.role === 'coach' && u.isActive).map((u) => ({ id: u.id, fullName: u.fullName }))),
      create: mutation('staff.manage', ({ db, me }, input: T.UserInput) => {
        const v = validate(userInputSchema, input);
        if (db.users.some((u) => u.username === v.username)) throw new ApiError(409, 'Bu login band', { issues: [{ path: ['username'], message: 'Login band' }] });
        const clientId = checkClientLink(db, v);
        const row: UserRow = { id: nextId(db.users), username: v.username, password: v.password, fullName: v.fullName, role: v.role, phone: v.phone, clientId, isActive: true, createdAt: nowISO(), lastLoginAt: null };
        db.users.push(row);
        audit(db, me, 'create', 'user', row.id, `${row.fullName} (${row.username})`);
        return toUser(row);
      }),
      update: mutation('staff.manage', ({ db, me }, id: number, input: T.UserUpdateInput) => {
        const u = db.users.find((x) => x.id === id);
        if (!u) throw notFound('Foydalanuvchi');
        const v = validate(userUpdateSchema, input);
        if (u.id === me.id && (v.role !== u.role || !v.isActive)) throw new ApiError(422, "O'z rolingizni o'zgartira yoki hisobingizni o'chira olmaysiz");
        if (u.role === 'coach' && v.role !== 'coach' && db.classes.some((c) => c.coachId === id && c.date >= todayISO()))
          throw new ApiError(409, "Murabbiyning rejalashtirilgan mashg'ulotlari bor. Avval ularni boshqa murabbiyga o'tkazing.");
        const clientId = checkClientLink(db, v, id);
        Object.assign(u, { fullName: v.fullName, role: v.role, phone: v.phone, clientId, isActive: v.isActive });
        if (v.password) u.password = v.password;
        audit(db, me, 'update', 'user', id, `${u.fullName}${v.password ? ' — parol yangilandi' : ''}`);
        return toUser(u);
      }),
    },

    /* ─────────── Audit ─────────── */
    audit: {
      list: query('audit.view', ({ db, ix }, q: T.AuditQuery) => {
        const s = q.search?.trim().toLowerCase();
        const rows = db.audit
          .filter((a) => (!q.entity || a.entity === q.entity) && (!q.action || a.action === q.action))
          .map((a): T.AuditEntry => {
            const u = a.userId ? ix.users.get(a.userId) : undefined;
            return { ...a, userName: u?.fullName ?? 'Tizim', userRole: u?.role ?? null };
          })
          .filter((a) => !s || a.summary.toLowerCase().includes(s) || a.userName.toLowerCase().includes(s))
          .sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id);
        return paginate(rows, q.page, q.pageSize ?? 20);
      }),
    },

    /* ─────────── Mijoz portali ─────────── */
    portal: {
      me: query('portal.view', ({ db, me, ix }) => {
        const c = me.clientId ? ix.clients.get(me.clientId) : undefined;
        if (!c) throw new ApiError(404, 'Akkauntingizga mijoz profili biriktirilmagan');
        const t = ix.today;
        const memberships = (ix.membershipsByClient.get(c.id) ?? []).map(ix.membership).sort((a, b) => b.startDate.localeCompare(a.startDate));
        const cur = ix.currentMembership(c.id);
        const att = (ix.attendanceByClient.get(c.id) ?? []).map(ix.attendanceRecord).sort((a, b) => b.date.localeCompare(a.date));
        const came = att.filter((a) => a.status !== 'absent');
        // Ketma-ket necha hafta kamida bitta mashg'ulotga kelgan
        let streak = 0;
        for (let w = startOfWeek(t); ; w = addDays(w, -7)) {
          const hit = came.some((a) => a.date >= w && a.date <= addDays(w, 6));
          if (!hit) {
            if (w === startOfWeek(t)) continue; // joriy hafta hali tugamagan
            break;
          }
          streak++;
          if (streak > 104) break;
        }
        return {
          client: ix.client(c),
          membership: cur ? ix.membership(cur) : null,
          memberships,
          upcomingClasses: c.groupId
            ? db.classes
                .filter((x) => x.groupId === c.groupId && x.date >= t && x.date <= addDays(t, 7))
                .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
                .map(ix.session)
            : [],
          attendance: att.slice(0, 90),
          payments: db.payments.filter((p) => p.clientId === c.id).map(ix.payment).sort((a, b) => b.paidOn.localeCompare(a.paidOn)),
          stats: {
            visits30d: came.filter((a) => a.date >= addDays(t, -30)).length,
            attendanceRate: pct(came.length, att.length),
            streakWeeks: streak,
          },
        } satisfies T.PortalData;
      }),
    },
  };
}
