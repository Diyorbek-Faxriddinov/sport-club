import type * as T from '@sportklub/shared';
import { addDays, startOfWeek } from '@sportklub/shared';
import { sql } from 'drizzle-orm';
import { Router } from 'express';
import { one, rows } from '../db/client';
import { allow, me } from '../lib/auth';
import { num, pct, todayISO } from '../lib/format';
import { HttpError } from '../lib/http';
import { loadAttendance, loadClients, loadMemberships, loadPayments, loadSessions } from '../services/read';

export const portalRouter = Router();

/** Ketma-ket necha hafta kamida bitta mashg'ulotga kelgan (joriy hafta hali tugamagan bo'lsa hisobga olinmaydi) */
function weekStreak(visitDates: string[], today: string): number {
  const visited = new Set(visitDates.map(startOfWeek));
  const current = startOfWeek(today);
  let streak = 0;
  for (let w = current; streak <= 104; w = addDays(w, -7)) {
    if (!visited.has(w)) {
      if (w === current) continue;
      break;
    }
    streak++;
  }
  return streak;
}

portalRouter.get('/me', allow('portal.view'), async (req, res) => {
  const user = me(req);
  const t = todayISO();
  const [client] = user.clientId ? await loadClients({ where: sql`cl.id = ${user.clientId}` }) : [];
  if (!client) throw new HttpError(404, 'Akkauntingizga mijoz profili biriktirilmagan');

  const [memberships, attendance, payments, upcomingClasses, visits, stats] = await Promise.all([
    loadMemberships({ where: sql`m.client_id = ${client.id}` }),
    loadAttendance({ where: sql`a.client_id = ${client.id}`, limit: 90 }),
    loadPayments({ where: sql`py.client_id = ${client.id}` }),
    client.groupId ? loadSessions({ where: sql`c.group_id = ${client.groupId} AND c.date BETWEEN ${t} AND ${addDays(t, 7)}` }) : Promise.resolve([]),
    rows<{ date: string }>(
      sql`SELECT DISTINCT c.date FROM attendance a JOIN classes c ON c.id = a.class_id WHERE a.client_id = ${client.id} AND a.status <> 'absent'`,
    ),
    one<{ total: number; came: number; came30: number }>(
      sql`SELECT COUNT(*) AS total, COALESCE(SUM(a.status <> 'absent'), 0) AS came,
          COALESCE(SUM(a.status <> 'absent' AND c.date >= ${addDays(t, -30)}), 0) AS came30
        FROM attendance a JOIN classes c ON c.id = a.class_id WHERE a.client_id = ${client.id}`,
    ),
  ]);

  res.json({
    client,
    membership: memberships.find((m) => m.id === client.currentMembership?.id) ?? null,
    memberships,
    upcomingClasses,
    attendance,
    payments,
    stats: {
      visits30d: num(stats?.came30),
      attendanceRate: pct(num(stats?.came), num(stats?.total)),
      streakWeeks: weekStreak(
        visits.map((v) => v.date),
        t,
      ),
    },
  } satisfies T.PortalData);
});
