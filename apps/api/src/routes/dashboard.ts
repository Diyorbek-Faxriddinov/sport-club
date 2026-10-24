import type * as T from '@sportklub/shared';
import { addDays, addMonths, endOfMonth, monthKey, startOfMonth, startOfWeek } from '@sportklub/shared';
import { sql } from 'drizzle-orm';
import { Router } from 'express';
import { one, rows } from '../db/client';
import { allow, me } from '../lib/auth';
import { dayEnd, dayStart, num, pct, todayISO } from '../lib/format';
import { clientStatusSql, count, loadGroups, loadMemberships, loadPayments, loadSessions } from '../services/read';

export const dashboardRouter = Router();

/** Davomat foizi: (keldi + kechikdi) / jami belgilar */
async function attendanceRate(where: ReturnType<typeof sql>) {
  const r = await one<{ total: number; came: number }>(
    sql`SELECT COUNT(*) AS total, COALESCE(SUM(a.status <> 'absent'), 0) AS came FROM attendance a JOIN classes c ON c.id = a.class_id WHERE ${where}`,
  );
  return pct(num(r?.came), num(r?.total));
}

export async function statusBreakdown(today: string) {
  const list = await rows<{ status: T.ClientStatus; n: number }>(sql`SELECT x.status, COUNT(*) AS n FROM (SELECT ${clientStatusSql(today)} AS status FROM clients cl) x GROUP BY x.status`);
  const by = new Map(list.map((r) => [r.status, num(r.n)]));
  return (['active', 'upcoming', 'expired', 'none'] as const).map((status) => ({ status, count: by.get(status) ?? 0 }));
}

dashboardRouter.get('/summary', allow('reports.view'), async (_req, res) => {
  const t = todayISO();
  const monthStart = startOfMonth(t);
  const prevStart = addMonths(monthStart, -1);
  const prevSameDay = addDays(prevStart, Math.min(Number(t.slice(8, 10)), Number(endOfMonth(prevStart).slice(8, 10))) - 1);

  const activeOn = (d: string) => count(sql`SELECT COUNT(DISTINCT client_id) AS n FROM memberships WHERE start_date <= ${d} AND end_date >= ${d}`);
  const paidBetween = (a: string, b: string) => count(sql`SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE status = 'paid' AND paid_on BETWEEN ${a} AND ${b}`);
  const newBetween = (a: string, b: string) => count(sql`SELECT COUNT(*) AS n FROM clients WHERE created_at >= ${dayStart(a)} AND created_at < ${dayEnd(b)}`);

  const trendFrom = addMonths(monthStart, -5);
  const [activeNow, active30, revenueMonth, revenuePrev, newNow, newPrev, pending, rate, trendRows, breakdown, todayClasses, expiringSoon, recentPayments] = await Promise.all([
    activeOn(t),
    activeOn(addDays(t, -30)),
    paidBetween(monthStart, t),
    paidBetween(prevStart, prevSameDay),
    newBetween(monthStart, t),
    newBetween(prevStart, prevSameDay),
    one<{ amount: number; n: number }>(sql`SELECT COALESCE(SUM(amount), 0) AS amount, COUNT(*) AS n FROM payments WHERE status = 'pending'`),
    attendanceRate(sql`c.date >= ${addDays(t, -30)} AND c.date < ${t}`),
    rows<{ m: string; status: T.PaymentStatus; s: number }>(
      sql`SELECT DATE_FORMAT(paid_on, '%Y-%m') AS m, status, SUM(amount) AS s FROM payments WHERE paid_on >= ${trendFrom} GROUP BY m, status`,
    ),
    statusBreakdown(t),
    loadSessions({ where: sql`c.date = ${t}` }),
    loadMemberships({
      where: sql`${t} BETWEEN m.start_date AND m.end_date AND m.end_date <= ${addDays(t, 7)}
        AND NOT EXISTS (SELECT 1 FROM memberships m2 WHERE m2.client_id = m.client_id AND m2.start_date > ${t})`,
      order: sql`m.end_date ASC, m.id ASC`,
      limit: 8,
    }),
    loadPayments({ order: sql`py.created_at DESC, py.id DESC`, limit: 6 }),
  ]);

  const revenueTrend = Array.from({ length: 6 }, (_, i) => {
    const month = monthKey(addMonths(monthStart, i - 5));
    const of = (s: T.PaymentStatus) => num(trendRows.find((r) => r.m === month && r.status === s)?.s);
    return { month, paid: of('paid'), pending: of('pending') };
  });

  res.json({
    kpis: {
      activeMembers: activeNow,
      activeMembersDelta: activeNow - active30,
      revenueMonth,
      revenueMonthDeltaPct: revenuePrev ? Math.round(((revenueMonth - revenuePrev) / revenuePrev) * 100) : null,
      newClientsMonth: newNow,
      newClientsDelta: newNow - newPrev,
      attendanceRate30d: rate,
      pendingAmount: num(pending?.amount),
      pendingCount: num(pending?.n),
    },
    revenueTrend,
    statusBreakdown: breakdown,
    todayClasses,
    expiringSoon,
    recentPayments,
  } satisfies T.DashboardSummary);
});

dashboardRouter.get('/coach', allow('attendance.mark'), async (req, res) => {
  const user = me(req);
  const t = todayISO();
  const week = startOfWeek(t);
  // Administrator barcha mashg'ulotlarni, murabbiy — faqat o'zinikini ko'radi
  const mine = user.role === 'admin' ? sql`1=1` : sql`c.coach_id = ${user.id}`;

  const [todayClasses, upcomingClasses, unmarkedClasses, weekClassCount, groups, rate30, trend] = await Promise.all([
    loadSessions({ where: sql`${mine} AND c.date = ${t}` }),
    loadSessions({ where: sql`${mine} AND c.date > ${t} AND c.date <= ${addDays(t, 7)}`, limit: 8 }),
    loadSessions({
      where: sql`${mine} AND c.date < ${t} AND c.date >= ${addDays(t, -14)} AND c.group_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM attendance ax WHERE ax.class_id = c.id)`,
    }),
    count(sql`SELECT COUNT(*) AS n FROM classes c WHERE ${mine} AND c.date BETWEEN ${week} AND ${addDays(week, 6)}`),
    loadGroups(sql`g.coach_id = ${user.id} OR g.id IN (SELECT DISTINCT c.group_id FROM classes c WHERE ${mine} AND c.group_id IS NOT NULL)`),
    attendanceRate(sql`${mine} AND c.date >= ${addDays(t, -30)} AND c.date < ${t}`),
    rows<{ date: string; title: string; total: number; came: number }>(
      sql`SELECT c.date, c.title, COUNT(a.id) AS total, COALESCE(SUM(a.status <> 'absent'), 0) AS came
        FROM classes c LEFT JOIN attendance a ON a.class_id = c.id
        WHERE ${mine} AND c.date < ${t} AND c.group_id IS NOT NULL
        GROUP BY c.id ORDER BY c.date DESC, c.start_time DESC LIMIT 14`,
    ),
  ]);

  res.json({
    todayClasses,
    upcomingClasses,
    unmarkedClasses,
    weekClassCount,
    groups,
    attendanceRate30d: rate30,
    attendanceTrend: trend.reverse().map((r) => ({ date: r.date, title: r.title, rate: pct(num(r.came), num(r.total)) })),
  } satisfies T.CoachDashboard);
});
