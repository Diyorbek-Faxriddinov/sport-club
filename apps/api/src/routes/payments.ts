import type * as T from '@sportklub/shared';
import { paymentInputSchema } from '@sportklub/shared';
import { and, eq, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db, one } from '../db/client';
import { clients, memberships, payments } from '../db/schema';
import { events } from '../events';
import { audit } from '../lib/audit';
import { allow, me } from '../lib/auth';
import { likeEscape, money, num, todayISO } from '../lib/format';
import { fieldError, HttpError, idParam, notFound, validate } from '../lib/http';
import { loadPayments, whereAll } from '../services/read';

export const paymentsRouter = Router();

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const listQuery = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
  status: z.enum(['paid', 'pending']).optional(),
  method: z.enum(['cash', 'card', 'transfer']).optional(),
  clientId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100_000).default(15),
});

async function getPayment(id: number) {
  const [p] = await loadPayments({ where: sql`py.id = ${id}` });
  if (!p) throw notFound("To'lov");
  return p;
}

paymentsRouter.get('/', allow('payments.view'), async (req, res) => {
  const q = validate(listQuery, req.query);
  const where = whereAll([
    !!q.from && sql`py.paid_on >= ${q.from}`,
    !!q.to && sql`py.paid_on <= ${q.to}`,
    !!q.status && sql`py.status = ${q.status}`,
    !!q.method && sql`py.method = ${q.method}`,
    q.clientId !== undefined && sql`py.client_id = ${q.clientId}`,
    !!q.search && sql`cl.full_name LIKE ${`%${likeEscape(q.search)}%`}`,
  ]);
  const [totals, items] = await Promise.all([
    one<{ n: number; paid: number; pending: number }>(
      sql`SELECT COUNT(*) AS n,
          COALESCE(SUM(CASE WHEN py.status = 'paid' THEN py.amount END), 0) AS paid,
          COALESCE(SUM(CASE WHEN py.status = 'pending' THEN py.amount END), 0) AS pending
        FROM payments py JOIN clients cl ON cl.id = py.client_id WHERE ${where}`,
    ),
    loadPayments({ where, limit: q.pageSize, offset: (q.page - 1) * q.pageSize }),
  ]);
  const total = num(totals?.n);
  res.json({
    items,
    total,
    page: q.page,
    pageSize: q.pageSize,
    totals: { paid: num(totals?.paid), pending: num(totals?.pending), count: total },
  } satisfies T.PaymentList);
});

paymentsRouter.post('/', allow('payments.manage'), async (req, res) => {
  const v = validate(paymentInputSchema, req.body);
  const [client] = await db.select({ fullName: clients.fullName, phone: clients.phone }).from(clients).where(eq(clients.id, v.clientId));
  if (!client) throw notFound('Mijoz');
  if (v.membershipId && !(await db.select({ id: memberships.id }).from(memberships).where(and(eq(memberships.id, v.membershipId), eq(memberships.clientId, v.clientId)))).length)
    throw new HttpError(422, 'Abonement bu mijozga tegishli emas');
  if (v.paidOn > todayISO()) throw fieldError(422, "To'lov sanasi kelajakda bo'lishi mumkin emas", 'paidOn', 'Kelajak sanasi');
  const user = me(req);
  const [{ id }] = await db
    .insert(payments)
    .values({ ...v, createdById: user.id, createdAt: new Date() })
    .$returningId();
  // Observer: audit va mijozga xabarnoma kuzatuvchilar tomonidan bajariladi
  await events.publish({ type: 'payment.recorded', actorId: user.id, payment: { id, clientId: v.clientId, clientName: client.fullName, clientPhone: client.phone, amount: v.amount, status: v.status } });
  res.status(201).json(await getPayment(id));
});

paymentsRouter.patch('/:id/paid', allow('payments.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  const p = await getPayment(id);
  await db.update(payments).set({ status: 'paid', paidOn: todayISO() }).where(eq(payments.id, id));
  await audit(me(req).id, 'update', 'payment', id, `${p.clientName} — to'langan deb belgilandi`);
  res.json(await getPayment(id));
});

paymentsRouter.delete('/:id', allow('payments.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  const p = await getPayment(id);
  await db.delete(payments).where(eq(payments.id, id));
  await audit(me(req).id, 'delete', 'payment', id, `${p.clientName} — ${money(p.amount)}`);
  res.status(204).end();
});
