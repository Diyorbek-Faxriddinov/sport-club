import type * as T from '@sportklub/shared';
import { groupInputSchema, planInputSchema } from '@sportklub/shared';
import { and, eq, gte, ne, sql } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/client';
import { classes, clients, groups, memberships, plans, users } from '../db/schema';
import { audit } from '../lib/audit';
import { allow, me } from '../lib/auth';
import { todayISO } from '../lib/format';
import { fieldError, HttpError, idParam, notFound, validate } from '../lib/http';
import { count, loadGroups, loadPlans } from '../services/read';

/* ───────────── Tariflar ───────────── */

export const plansRouter = Router();

async function getPlan(id: number) {
  const [p] = await loadPlans(sql`p.id = ${id}`);
  if (!p) throw notFound('Tarif');
  return p;
}

/** Nom unikal (registrga qaramay — MySQL collation shuni ta'minlaydi) */
async function ensurePlanName(name: string, selfId?: number) {
  const dup = await db
    .select({ id: plans.id })
    .from(plans)
    .where(selfId ? and(eq(plans.name, name), ne(plans.id, selfId)) : eq(plans.name, name))
    .limit(1);
  if (dup.length) throw fieldError(409, 'Bu nomdagi tarif mavjud', 'name', 'Nom band');
}

plansRouter.get('/', allow('catalog.view'), async (_req, res) => {
  res.json(await loadPlans());
});

plansRouter.post('/', allow('catalog.manage'), async (req, res) => {
  const v = validate(planInputSchema, req.body);
  await ensurePlanName(v.name);
  const [{ id }] = await db.insert(plans).values(v).$returningId();
  await audit(me(req).id, 'create', 'plan', id, v.name);
  res.status(201).json(await getPlan(id));
});

plansRouter.put('/:id', allow('catalog.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  await getPlan(id);
  const v = validate(planInputSchema, req.body);
  await ensurePlanName(v.name, id);
  await db.update(plans).set(v).where(eq(plans.id, id));
  await audit(me(req).id, 'update', 'plan', id, v.name);
  res.json(await getPlan(id));
});

plansRouter.delete('/:id', allow('catalog.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  const p = await getPlan(id);
  if ((await db.select({ id: memberships.id }).from(memberships).where(eq(memberships.planId, id)).limit(1)).length)
    throw new HttpError(409, "Bu tarif bo'yicha abonementlar sotilgan. O'chirish o'rniga nofaol qiling.");
  await db.delete(plans).where(eq(plans.id, id));
  await audit(me(req).id, 'delete', 'plan', id, p.name);
  res.status(204).end();
});

/* ───────────── Guruhlar ───────────── */

export const groupsRouter = Router();

async function getGroup(id: number) {
  const [g] = await loadGroups(sql`g.id = ${id}`);
  if (!g) throw notFound('Guruh');
  return g;
}

/** Murabbiy mavjud, faol va aynan murabbiy rolida bo'lishi kerak */
export async function ensureCoach(coachId: number) {
  const [u] = await db.select({ role: users.role, isActive: users.isActive }).from(users).where(eq(users.id, coachId));
  if (!u || u.role !== 'coach' || !u.isActive) throw fieldError(422, 'Murabbiy topilmadi yoki faol emas', 'coachId', 'Murabbiyni tanlang');
}

async function checkGroupInput(v: T.GroupInput, selfId?: number) {
  if (v.coachId) await ensureCoach(v.coachId);
  const dup = await db
    .select({ id: groups.id })
    .from(groups)
    .where(selfId ? and(eq(groups.name, v.name), ne(groups.id, selfId)) : eq(groups.name, v.name))
    .limit(1);
  if (dup.length) throw fieldError(409, 'Bu nomdagi guruh mavjud', 'name', 'Nom band');
}

groupsRouter.get('/', allow('catalog.view'), async (_req, res) => {
  res.json(await loadGroups());
});

groupsRouter.post('/', allow('catalog.manage'), async (req, res) => {
  const v = validate(groupInputSchema, req.body);
  await checkGroupInput(v);
  const [{ id }] = await db
    .insert(groups)
    .values({ ...v, createdAt: new Date() })
    .$returningId();
  await audit(me(req).id, 'create', 'group', id, v.name);
  res.status(201).json(await getGroup(id));
});

groupsRouter.put('/:id', allow('catalog.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  await getGroup(id);
  const v = validate(groupInputSchema, req.body);
  await checkGroupInput(v, id);
  await db.update(groups).set(v).where(eq(groups.id, id));
  await audit(me(req).id, 'update', 'group', id, v.name);
  res.json(await getGroup(id));
});

groupsRouter.delete('/:id', allow('catalog.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  const g = await getGroup(id);
  const members = await count(sql`SELECT COUNT(*) AS n FROM ${clients} WHERE ${clients.groupId} = ${id}`);
  if (members) throw new HttpError(409, `Guruhda ${members} ta mijoz bor. Avval ularni boshqa guruhga o'tkazing.`);
  if ((await db.select({ id: classes.id }).from(classes).where(and(eq(classes.groupId, id), gte(classes.date, todayISO()))).limit(1)).length)
    throw new HttpError(409, "Guruhning rejalashtirilgan mashg'ulotlari bor.");
  // O'tgan mashg'ulotlardagi group_id FK orqali NULL bo'ladi
  await db.delete(groups).where(eq(groups.id, id));
  await audit(me(req).id, 'delete', 'group', id, g.name);
  res.status(204).end();
});
