import type * as T from '@sportklub/shared';
import { addDays, clientInputSchema } from '@sportklub/shared';
import { and, eq, ne, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db, one } from '../db/client';
import { clients, groups, payments, users } from '../db/schema';
import { audit } from '../lib/audit';
import { allow, me } from '../lib/auth';
import { likeEscape, num, pct, todayISO } from '../lib/format';
import { fieldError, HttpError, idParam, notFound, validate } from '../lib/http';
import { clientStatusSql, count, loadAttendance, loadClients, loadMemberships, loadPayments, paginate, whereAll } from '../services/read';

export const clientsRouter = Router();

const listQuery = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['active', 'upcoming', 'expired', 'none']).optional(),
  groupId: z.coerce.number().int().positive().optional(),
  sort: z.enum(['name', 'recent']).default('name'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(10_000).default(12),
});

export async function getClient(id: number) {
  const [c] = await loadClients({ where: sql`cl.id = ${id}` });
  if (!c) throw notFound('Mijoz');
  return c;
}

clientsRouter.get('/', allow('clients.view'), async (req, res) => {
  const q = validate(listQuery, req.query);
  const t = todayISO();
  const s = q.search?.toLowerCase();
  const digits = s?.replace(/\D/g, '');
  const where = whereAll([
    q.groupId !== undefined && sql`cl.group_id = ${q.groupId}`,
    !!s &&
      (digits
        ? sql`(cl.full_name LIKE ${`%${likeEscape(s)}%`} OR REPLACE(cl.phone, ' ', '') LIKE ${`%${digits}%`})`
        : sql`cl.full_name LIKE ${`%${likeEscape(s)}%`}`),
    !!q.status && sql`${clientStatusSql(t)} = ${q.status}`,
  ]);
  const [total, items] = await Promise.all([
    count(sql`SELECT COUNT(*) AS n FROM clients cl WHERE ${where}`),
    loadClients({
      where,
      order: q.sort === 'recent' ? sql`cl.created_at DESC, cl.id DESC` : sql`cl.full_name ASC, cl.id ASC`,
      limit: q.pageSize,
      offset: (q.page - 1) * q.pageSize,
    }),
  ]);
  res.json(paginate(items, total, q.page, q.pageSize));
});

clientsRouter.get('/:id', allow('clients.view'), async (req, res) => {
  const id = idParam(req.params.id);
  const t = todayISO();
  const client = await getClient(id);
  const [memberships, paymentList, attendance, stats, paid] = await Promise.all([
    loadMemberships({ where: sql`m.client_id = ${id}` }),
    loadPayments({ where: sql`py.client_id = ${id}` }),
    loadAttendance({ where: sql`a.client_id = ${id}`, limit: 60 }),
    one<{ total: number; came: number; came30: number }>(
      sql`SELECT COUNT(*) AS total, COALESCE(SUM(a.status <> 'absent'), 0) AS came,
          COALESCE(SUM(a.status <> 'absent' AND c.date >= ${addDays(t, -30)}), 0) AS came30
        FROM attendance a JOIN classes c ON c.id = a.class_id WHERE a.client_id = ${id}`,
    ),
    count(sql`SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE client_id = ${id} AND status = 'paid'`),
  ]);
  res.json({
    ...client,
    memberships,
    payments: paymentList,
    attendance,
    stats: { visits30d: num(stats?.came30), attendanceRate: pct(num(stats?.came), num(stats?.total)), totalPaid: paid },
  } satisfies T.ClientDetail);
});

async function checkClientInput(v: T.ClientInput, selfId?: number) {
  const dup = await db
    .select({ id: clients.id })
    .from(clients)
    .where(selfId ? and(eq(clients.phone, v.phone), ne(clients.id, selfId)) : eq(clients.phone, v.phone))
    .limit(1);
  if (dup.length) throw fieldError(409, selfId ? 'Bu telefon raqamli boshqa mijoz mavjud' : 'Bu telefon raqamli mijoz allaqachon mavjud', 'phone', 'Raqam band');
  if (v.groupId && !(await db.select({ id: groups.id }).from(groups).where(eq(groups.id, v.groupId))).length) throw notFound('Guruh');
}

clientsRouter.post('/', allow('clients.manage'), async (req, res) => {
  const v = validate(clientInputSchema, req.body);
  await checkClientInput(v);
  const [{ id }] = await db.insert(clients).values({ ...v, createdAt: new Date() }).$returningId();
  await audit(me(req).id, 'create', 'client', id, v.fullName);
  res.status(201).json(await getClient(id));
});

clientsRouter.put('/:id', allow('clients.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  await getClient(id);
  const v = validate(clientInputSchema, req.body);
  await checkClientInput(v, id);
  await db.update(clients).set(v).where(eq(clients.id, id));
  await audit(me(req).id, 'update', 'client', id, v.fullName);
  res.json(await getClient(id));
});

clientsRouter.delete('/:id', allow('clients.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  const c = await getClient(id);
  if ((await db.select({ id: payments.id }).from(payments).where(eq(payments.clientId, id)).limit(1)).length)
    throw new HttpError(409, "To'lovlari mavjud mijozni o'chirib bo'lmaydi — moliyaviy tarix saqlanishi shart.");
  if ((await db.select({ id: users.id }).from(users).where(eq(users.clientId, id)).limit(1)).length)
    throw new HttpError(409, "Mijozga akkaunt biriktirilgan. Avval akkauntni o'chiring.");
  // Abonementlar va davomat FK orqali (ON DELETE CASCADE) o'chadi
  await db.delete(clients).where(eq(clients.id, id));
  await audit(me(req).id, 'delete', 'client', id, c.fullName);
  res.status(204).end();
});
