import { addDays, membershipInputSchema } from '@sportklub/shared';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client';
import { clients, memberships, payments, plans } from '../db/schema';
import { audit } from '../lib/audit';
import { allow, me } from '../lib/auth';
import { likeEscape, money, todayISO } from '../lib/format';
import { fieldError, HttpError, idParam, notFound, validate } from '../lib/http';
import { count, loadMemberships, paginate, whereAll } from '../services/read';

export const membershipsRouter = Router();

const listQuery = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['active', 'upcoming', 'expired']).optional(),
  planId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(10_000).default(12),
});

membershipsRouter.get('/', allow('memberships.view'), async (req, res) => {
  const q = validate(listQuery, req.query);
  const t = todayISO();
  const where = whereAll([
    q.planId !== undefined && sql`m.plan_id = ${q.planId}`,
    q.status === 'active' && sql`${t} BETWEEN m.start_date AND m.end_date`,
    q.status === 'upcoming' && sql`m.start_date > ${t}`,
    q.status === 'expired' && sql`m.end_date < ${t}`,
    !!q.search && sql`cl.full_name LIKE ${`%${likeEscape(q.search)}%`}`,
  ]);
  const [total, items] = await Promise.all([
    count(sql`SELECT COUNT(*) AS n FROM memberships m JOIN clients cl ON cl.id = m.client_id WHERE ${where}`),
    loadMemberships({ where, limit: q.pageSize, offset: (q.page - 1) * q.pageSize }),
  ]);
  res.json(paginate(items, total, q.page, q.pageSize));
});

membershipsRouter.post('/', allow('memberships.manage'), async (req, res) => {
  const user = me(req);
  const v = validate(membershipInputSchema, req.body);
  const [client] = await db.select().from(clients).where(eq(clients.id, v.clientId));
  if (!client) throw notFound('Mijoz');
  const [plan] = await db.select().from(plans).where(eq(plans.id, v.planId));
  if (!plan) throw notFound('Tarif');
  if (!plan.isActive) throw new HttpError(422, 'Bu tarif sotuvda emas');

  const id = await db.transaction(async (tx) => {
    // Ustma-ust tushadigan abonementni tranzaksiya ichida qulflab tekshiramiz
    const [overlap] = await tx
      .select({ startDate: memberships.startDate, endDate: memberships.endDate })
      .from(memberships)
      .where(and(eq(memberships.clientId, v.clientId), lte(memberships.startDate, v.endDate), gte(memberships.endDate, v.startDate)))
      .limit(1)
      .for('update');
    if (overlap)
      throw fieldError(
        409,
        `Bu davrda mijozning boshqa abonementi bor (${overlap.startDate} — ${overlap.endDate}). Yangisini ${addDays(overlap.endDate, 1)} dan boshlang.`,
        'startDate',
        'Mavjud abonement bilan ustma-ust',
      );
    const [{ id }] = await tx
      .insert(memberships)
      .values({ clientId: v.clientId, planId: v.planId, startDate: v.startDate, endDate: v.endDate, price: v.price, createdAt: new Date() })
      .$returningId();
    await audit(user.id, 'create', 'membership', id, `${client.fullName} — ${plan.name}`, tx);
    if (v.recordPayment && v.price > 0) {
      const [p] = await tx
        .insert(payments)
        .values({ clientId: v.clientId, membershipId: id, amount: v.price, method: v.paymentMethod, status: 'paid', paidOn: todayISO(), createdById: user.id, createdAt: new Date() })
        .$returningId();
      await audit(user.id, 'create', 'payment', p.id, `${client.fullName} — ${money(v.price)}`, tx);
    }
    return id;
  });

  const [m] = await loadMemberships({ where: sql`m.id = ${id}` });
  res.status(201).json(m);
});

membershipsRouter.delete('/:id', allow('memberships.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  const [m] = await loadMemberships({ where: sql`m.id = ${id}` });
  if (!m) throw notFound('Abonement');
  if ((await db.select({ id: payments.id }).from(payments).where(and(eq(payments.membershipId, id), eq(payments.status, 'paid'))).limit(1)).length)
    throw new HttpError(409, "To'langan abonementni o'chirib bo'lmaydi. Avval to'lovni bekor qiling.");
  await db.transaction(async (tx) => {
    await tx.delete(payments).where(eq(payments.membershipId, id));
    await tx.delete(memberships).where(eq(memberships.id, id));
    await audit(me(req).id, 'delete', 'membership', id, `${m.clientName} — ${m.planName}`, tx);
  });
  res.status(204).end();
});
