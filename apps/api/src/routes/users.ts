import type * as T from '@sportklub/shared';
import { userInputSchema, userUpdateSchema } from '@sportklub/shared';
import bcrypt from 'bcryptjs';
import { and, asc, eq, gte, ne } from 'drizzle-orm';
import { Router } from 'express';
import { config } from '../config';
import { db } from '../db/client';
import { classes, clients, users } from '../db/schema';
import { audit } from '../lib/audit';
import { allow, bumpTokenVersion, me, toUserDto } from '../lib/auth';
import { todayISO } from '../lib/format';
import { fieldError, HttpError, idParam, notFound, validate } from '../lib/http';

export const usersRouter = Router();

/** Mijoz roli uchun: mijoz mavjud va unga boshqa akkaunt biriktirilmagan bo'lishi kerak */
async function clientLink(input: { role: T.Role; clientId: number | null }, selfId?: number): Promise<number | null> {
  if (input.role !== 'client') return null;
  const clientId = input.clientId!;
  if (!(await db.select({ id: clients.id }).from(clients).where(eq(clients.id, clientId))).length) throw notFound('Mijoz');
  const taken = await db
    .select({ id: users.id })
    .from(users)
    .where(selfId ? and(eq(users.clientId, clientId), ne(users.id, selfId)) : eq(users.clientId, clientId))
    .limit(1);
  if (taken.length) throw fieldError(409, 'Bu mijozga allaqachon akkaunt biriktirilgan', 'clientId', 'Akkaunt allaqachon mavjud');
  return clientId;
}

usersRouter.get('/', allow('staff.manage'), async (_req, res) => {
  const list = await db.select().from(users).orderBy(asc(users.role), asc(users.fullName));
  res.json(list.map(toUserDto));
});

usersRouter.get('/coaches', allow('staff.view'), async (_req, res) => {
  res.json(
    await db
      .select({ id: users.id, fullName: users.fullName })
      .from(users)
      .where(and(eq(users.role, 'coach'), eq(users.isActive, true)))
      .orderBy(asc(users.fullName)),
  );
});

usersRouter.post('/', allow('staff.manage'), async (req, res) => {
  const v = validate(userInputSchema, req.body);
  if ((await db.select({ id: users.id }).from(users).where(eq(users.username, v.username))).length) throw fieldError(409, 'Bu login band', 'username', 'Login band');
  const clientId = await clientLink(v);
  const [{ id }] = await db
    .insert(users)
    .values({
      username: v.username,
      passwordHash: await bcrypt.hash(v.password, config.bcryptRounds),
      fullName: v.fullName,
      role: v.role,
      phone: v.phone,
      clientId,
      createdAt: new Date(),
    })
    .$returningId();
  await audit(me(req).id, 'create', 'user', id, `${v.fullName} (${v.username})`);
  const [u] = await db.select().from(users).where(eq(users.id, id));
  res.status(201).json(toUserDto(u!));
});

usersRouter.put('/:id', allow('staff.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  const actor = me(req);
  const [u] = await db.select().from(users).where(eq(users.id, id));
  if (!u) throw notFound('Foydalanuvchi');
  const v = validate(userUpdateSchema, req.body);
  if (u.id === actor.id && (v.role !== u.role || !v.isActive)) throw new HttpError(422, "O'z rolingizni o'zgartira yoki hisobingizni o'chira olmaysiz");
  // 3-topshiriq, TC-11: avval faqat rol o'zgarishi tekshirilardi — o'chirib qo'yish (isActive=false) ham shu qoidaga kiradi
  const leavesCoaching = u.role === 'coach' && (v.role !== 'coach' || !v.isActive);
  if (leavesCoaching && (await db.select({ id: classes.id }).from(classes).where(and(eq(classes.coachId, id), gte(classes.date, todayISO()))).limit(1)).length)
    throw new HttpError(409, "Murabbiyning rejalashtirilgan mashg'ulotlari bor. Avval ularni boshqa murabbiyga o'tkazing.");
  const clientId = await clientLink(v, id);
  await db
    .update(users)
    .set({
      fullName: v.fullName,
      role: v.role,
      phone: v.phone,
      clientId,
      isActive: v.isActive,
      ...(v.password ? { passwordHash: await bcrypt.hash(v.password, config.bcryptRounds), ...bumpTokenVersion } : {}),
    })
    .where(eq(users.id, id));
  await audit(actor.id, 'update', 'user', id, `${v.fullName}${v.password ? ' — parol yangilandi' : ''}`);
  const [updated] = await db.select().from(users).where(eq(users.id, id));
  res.json(toUserDto(updated!));
});
