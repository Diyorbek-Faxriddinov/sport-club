import type * as T from '@sportklub/shared';
import { addMonths, monthKey, startOfMonth } from '@sportklub/shared';
import { sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { one, rows } from '../db/client';
import { allow } from '../lib/auth';
import { dayEnd, dayStart, localDate, num, pct, todayISO } from '../lib/format';
import { validate } from '../lib/http';
import { count } from '../services/read';
import { statusBreakdown } from './dashboard';

export const reportsRouter = Router();

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const rangeQuery = z.object({ from: isoDate.optional(), to: isoDate.optional() });

reportsRouter.get('/overview', allow('reports.view'), async (req, res) => {
  const q = validate(rangeQuery, req.query);
  const t = todayISO();
  const first = await one<{ d: string | null }>(sql`SELECT MIN(paid_on) AS d FROM payments`);
  const from = q.from ?? first?.d ?? t;
  const to = q.to ?? t;

  const months: string[] = [];
  for (let m = startOfMonth(from); m <= to; m = addMonths(m, 1)) months.push(monthKey(m));

  const inRange = sql`py.paid_on BETWEEN ${from} AND ${to}`;
  const classRange = sql`c.date BETWEEN ${from} AND ${to}`;

  const [revenue, byMonthRows, byMethodRows, byPlanRows, clientDates, sold, att, weekdayRows, groupRows, topRows, breakdown] = await Promise.all([
    one<{ total: number; pending: number; n: number }>(
      sql`SELECT COALESCE(SUM(CASE WHEN py.status = 'paid' THEN py.amount END), 0) AS total,
          COALESCE(SUM(CASE WHEN py.status = 'pending' THEN py.amount END), 0) AS pending,
          COALESCE(SUM(py.status = 'paid'), 0) AS n
        FROM payments py WHERE ${inRange}`,
    ),
    rows<{ m: string; status: T.PaymentStatus; s: number }>(
      sql`SELECT DATE_FORMAT(py.paid_on, '%Y-%m') AS m, py.status, SUM(py.amount) AS s FROM payments py WHERE ${inRange} GROUP BY m, py.status`,
    ),
    rows<{ method: T.PaymentMethod; amount: number; n: number }>(
      sql`SELECT py.method, SUM(py.amount) AS amount, COUNT(*) AS n FROM payments py WHERE ${inRange} AND py.status = 'paid' GROUP BY py.method`,
    ),
    rows<{ planName: string | null; color: string | null; amount: number; n: number }>(
      sql`SELECT pl.name AS planName, pl.color, SUM(py.amount) AS amount, COUNT(*) AS n
        FROM payments py LEFT JOIN memberships m ON m.id = py.membership_id LEFT JOIN plans pl ON pl.id = m.plan_id
        WHERE ${inRange} AND py.status = 'paid'
        GROUP BY pl.id, pl.name, pl.color ORDER BY amount DESC`,
    ),
    // Mijozlar oz — oylar bo'yicha mahalliy vaqt zonasida JS'da guruhlaymiz
    rows<{ createdAt: string | Date }>(sql`SELECT created_at AS createdAt FROM clients`),
    count(sql`SELECT COUNT(*) AS n FROM memberships WHERE created_at >= ${dayStart(from)} AND created_at < ${dayEnd(to)}`),
    one<{ total: number; came: number }>(
      sql`SELECT COUNT(*) AS total, COALESCE(SUM(a.status <> 'absent'), 0) AS came FROM attendance a JOIN classes c ON c.id = a.class_id WHERE ${classRange}`,
    ),
    rows<{ wd: number; status: T.AttendanceStatus; n: number }>(
      sql`SELECT WEEKDAY(c.date) AS wd, a.status, COUNT(*) AS n FROM attendance a JOIN classes c ON c.id = a.class_id WHERE ${classRange} GROUP BY wd, a.status`,
    ),
    rows<{ groupName: string; color: string; present: number; total: number }>(
      sql`SELECT g.name AS groupName, g.color, COALESCE(SUM(a.status <> 'absent'), 0) AS present, COUNT(*) AS total
        FROM attendance a JOIN classes c ON c.id = a.class_id JOIN training_groups g ON g.id = c.group_id
        WHERE ${classRange} GROUP BY g.id, g.name, g.color`,
    ),
    rows<{ clientId: number; clientName: string; visits: number }>(
      sql`SELECT a.client_id AS clientId, cl.full_name AS clientName, COUNT(*) AS visits
        FROM attendance a JOIN classes c ON c.id = a.class_id JOIN clients cl ON cl.id = a.client_id
        WHERE ${classRange} AND a.status <> 'absent'
        GROUP BY a.client_id, cl.full_name ORDER BY visits DESC, cl.full_name ASC LIMIT 8`,
    ),
    statusBreakdown(t),
  ]);

  const total = num(revenue?.total);
  const paidCount = num(revenue?.n);
  const created = clientDates.map((c) => localDate(c.createdAt));

  const weekday = Array.from({ length: 7 }, (_, i) => ({ weekday: i, present: 0, late: 0, absent: 0 }));
  for (const r of weekdayRows) weekday[num(r.wd)]![r.status] = num(r.n);

  res.json({
    range: { from, to },
    revenue: {
      total,
      pending: num(revenue?.pending),
      count: paidCount,
      averageCheck: paidCount ? Math.round(total / paidCount) : 0,
      byMonth: months.map((month) => ({
        month,
        paid: num(byMonthRows.find((r) => r.m === month && r.status === 'paid')?.s),
        pending: num(byMonthRows.find((r) => r.m === month && r.status === 'pending')?.s),
      })),
      byMethod: (['cash', 'card', 'transfer'] as const).map((method) => {
        const r = byMethodRows.find((x) => x.method === method);
        return { method, amount: num(r?.amount), count: num(r?.n) };
      }),
      byPlan: byPlanRows.map((r) => ({ planName: r.planName ?? 'Boshqa', color: r.color ?? '#64748b', amount: num(r.amount), count: num(r.n) })),
    },
    clients: {
      total: created.length,
      newInRange: created.filter((d) => d >= from && d <= to).length,
      byMonth: months.map((month) => ({ month, count: created.filter((d) => monthKey(d) === month).length })),
      statusBreakdown: breakdown,
    },
    memberships: { soldInRange: sold },
    attendance: {
      rate: pct(num(att?.came), num(att?.total)),
      totalMarks: num(att?.total),
      byGroup: groupRows
        .map((g) => ({ groupName: g.groupName, color: g.color, present: num(g.present), total: num(g.total), rate: pct(num(g.present), num(g.total)) }))
        .sort((a, b) => b.rate - a.rate),
      byWeekday: weekday,
      topClients: topRows.map((r) => ({ clientId: r.clientId, clientName: r.clientName, visits: num(r.visits) })),
    },
  } satisfies T.ReportsOverview);
});
