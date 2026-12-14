import { changePasswordSchema, loginSchema } from '@sportklub/shared';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { config } from '../config';
import { db } from '../db/client';
import { loginAttempts, users } from '../db/schema';
import { audit } from '../lib/audit';
import { authenticate, bumpTokenVersion, me, signToken, toUserDto } from '../lib/auth';
import { fieldError, HttpError, validate } from '../lib/http';
import { FailureLimiter } from '../lib/rate-limit';

export const authRouter = Router();

// Mavjud bo'lmagan login uchun ham bcrypt ishlaydi — javob vaqti orqali login borligini bilib bo'lmasin
let dummyHash: string | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync('timing-guard', config.bcryptRounds));

const ipFailures = new FailureLimiter(config.ipLockout.maxFailures, config.ipLockout.minutes * 60_000);

authRouter.post('/login', async (req, res) => {
  const ip = req.ip ?? 'unknown';
  const wait = ipFailures.retryAfter(ip);
  if (wait > 0) throw new HttpError(429, `Bu tarmoqdan juda ko'p muvaffaqiyatsiz urinish. ${Math.ceil(wait / 60_000)} daqiqadan keyin qayta urinib ko'ring.`);
  const { username, password } = validate(loginSchema, req.body);
  const key = username.toLowerCase();
  const now = Date.now();
  const { attempts, minutes } = config.lockout;

  const [att] = await db.select().from(loginAttempts).where(eq(loginAttempts.username, key));
  if (att && att.count >= attempts && att.lockedUntil.getTime() > now) {
    const left = Math.ceil((att.lockedUntil.getTime() - now) / 60000);
    throw new HttpError(429, `Ko'p marta xato kiritildi. Hisob ${left} daqiqaga bloklangan.`);
  }

  const [u] = await db.select().from(users).where(eq(users.username, key)).limit(1);
  const ok = u ? await bcrypt.compare(password, u.passwordHash) : (await bcrypt.compare(password, getDummyHash()), false);

  if (!u || !ok) {
    const count = (att && att.lockedUntil.getTime() > now ? att.count : 0) + 1;
    const lockedUntil = new Date(now + minutes * 60_000);
    await db.insert(loginAttempts).values({ username: key, count, lockedUntil }).onDuplicateKeyUpdate({ set: { count, lockedUntil } });
    ipFailures.fail(ip);
    const left = attempts - count;
    throw new HttpError(401, left > 0 ? `Login yoki parol noto'g'ri. Yana ${left} ta urinish qoldi.` : `Hisob ${minutes} daqiqaga bloklandi.`);
  }
  if (!u.isActive) throw new HttpError(403, "Hisob o'chirilgan. Administratorga murojaat qiling.");

  const lastLoginAt = new Date();
  await db.delete(loginAttempts).where(eq(loginAttempts.username, key));
  await db.update(users).set({ lastLoginAt }).where(eq(users.id, u.id));
  await audit(u.id, 'login', 'session', null, 'Tizimga kirdi');

  res.json({ token: signToken(u), user: toUserDto({ ...u, lastLoginAt }) });
});

authRouter.get('/me', authenticate, (req, res) => {
  res.json(toUserDto(me(req)));
});

authRouter.post('/password', authenticate, async (req, res) => {
  const user = me(req);
  const v = validate(changePasswordSchema, req.body);
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!row || !(await bcrypt.compare(v.currentPassword, row.hash))) throw fieldError(422, "Joriy parol noto'g'ri", 'currentPassword');
  await db
    .update(users)
    .set({ passwordHash: await bcrypt.hash(v.newPassword, config.bcryptRounds), ...bumpTokenVersion })
    .where(eq(users.id, user.id));
  await audit(user.id, 'update', 'user', user.id, "Parolini o'zgartirdi");
  // Boshqa qurilmalardagi seanslar bekor bo'ldi; joriy seans uzilmasligi uchun yangi token qaytariladi
  const [fresh] = await db.select().from(users).where(eq(users.id, user.id));
  res.json({ token: signToken(fresh!) });
});
