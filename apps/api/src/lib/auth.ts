import type { Permission, User } from '@sportklub/shared';
import { can } from '@sportklub/shared';
import { and, eq } from 'drizzle-orm';
import type { Request, RequestHandler } from 'express';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import { config } from '../config';
import { db } from '../db/client';
import { users } from '../db/schema';
import { isoReq, iso } from './format';
import { HttpError } from './http';

export type UserRecord = typeof users.$inferSelect;
export type AuthUser = Omit<UserRecord, 'passwordHash'>;

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export function signToken(u: Pick<UserRecord, 'id' | 'role'>): string {
  return jwt.sign({ role: u.role }, config.jwt.secret, {
    subject: String(u.id),
    expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'],
  });
}

export function toUserDto(u: AuthUser | UserRecord): User {
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    role: u.role,
    phone: u.phone,
    clientId: u.clientId,
    isActive: u.isActive,
    createdAt: isoReq(u.createdAt),
    lastLoginAt: iso(u.lastLoginAt),
  };
}

/**
 * Bearer tokenni tekshiradi va foydalanuvchini bazadan qayta o'qiydi —
 * shunda o'chirilgan akkaunt yoki o'zgargan rol darhol kuchga kiradi.
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Kirish talab etiladi');
  let id: number;
  try {
    id = Number((jwt.verify(header.slice(7), config.jwt.secret) as JwtPayload).sub);
  } catch {
    throw new HttpError(401, 'Sessiya tugagan. Qaytadan kiring.');
  }
  const [u] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, id), eq(users.isActive, true)))
    .limit(1);
  if (!u) throw new HttpError(401, 'Sessiya tugagan. Qaytadan kiring.');
  const { passwordHash: _hash, ...user } = u;
  req.user = user;
  next();
};

/** Ruxsat tekshiruvi — matritsa packages/shared/src/roles.ts da */
export const allow =
  (permission: Permission): RequestHandler =>
  (req, _res, next) => {
    if (!can(req.user?.role, permission)) throw new HttpError(403, "Bu amal uchun ruxsat yo'q");
    next();
  };

export function me(req: Request): AuthUser {
  if (!req.user) throw new HttpError(401, 'Kirish talab etiladi');
  return req.user;
}
