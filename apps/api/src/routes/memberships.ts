import { membershipInputSchema } from '@sportklub/shared';
import { and, eq, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client';
import { memberships, payments } from '../db/schema';
import { audit } from '../lib/audit';
import { allow, me } from '../lib/auth';
import { likeEscape, todayISO } from '../lib/format';
import { HttpError, idParam, notFound, validate } from '../lib/http';
import { membershipSales } from '../services/membership-sales';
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

// Facade: barcha quyi tizimlar (mijoz, tarif, ustma-ustlik, tranzaksiya, to'lov, hodisalar) MembershipSalesFacade ichida
membershipsRouter.post('/', allow('memberships.manage'), async (req, res) => {
  res.status(201).json(await membershipSales.sell(validate(membershipInputSchema, req.body), me(req).id));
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
