import { createDemoData } from '@sportklub/shared/demo';
import bcrypt from 'bcryptjs';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { fileURLToPath } from 'node:url';
import { config } from '../config';
import * as s from './schema';

const TABLES = ['audit_log', 'attendance', 'payments', 'memberships', 'classes', 'users', 'clients', 'training_groups', 'plans', 'login_attempts'];

/** Partiyalab yozish — katta INSERT'lar paket chegarasidan oshmasin */
async function insertChunked<T>(rows: T[], insert: (chunk: T[]) => Promise<unknown>, size = 500) {
  for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size));
}

/**
 * Bazani TOZALAB, demo ma'lumotlar bilan to'ldiradi (frontend mock'i bilan aynan bir xil to'plam).
 * Faqat ishlab chiqish va test uchun!
 */
export async function seedDatabase(database = config.db.database) {
  if (config.env === 'production') throw new Error("Ishlab chiqarish bazasini seed qilib bo'lmaydi");
  const d = createDemoData();
  const conn = await mysql.createConnection({ ...config.db, database, timezone: 'Z' });
  await conn.query("SET time_zone = '+00:00'");
  const db = drizzle(conn, { schema: s, mode: 'default' });
  const date = (v: string) => new Date(v);

  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of TABLES) await conn.query(`TRUNCATE TABLE \`${t}\``);
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');

  const hashes = new Map<string, string>();
  for (const u of d.users) if (!hashes.has(u.password)) hashes.set(u.password, await bcrypt.hash(u.password, config.bcryptRounds));

  // Aylanma FK'lar sababli tartib: xodimlar → guruhlar/tariflar → mijozlar → mijoz akkauntlari
  const userRow = (u: (typeof d.users)[number]) => ({
    id: u.id,
    username: u.username,
    passwordHash: hashes.get(u.password)!,
    fullName: u.fullName,
    role: u.role,
    phone: u.phone,
    clientId: u.clientId,
    isActive: u.isActive,
    createdAt: date(u.createdAt),
    lastLoginAt: u.lastLoginAt ? date(u.lastLoginAt) : null,
  });
  await db.insert(s.users).values(d.users.filter((u) => u.clientId === null).map(userRow));
  await db.insert(s.groups).values(d.groups.map((g) => ({ ...g, createdAt: date(g.createdAt) })));
  await db.insert(s.plans).values(d.plans);
  await insertChunked(d.clients, (c) => db.insert(s.clients).values(c.map((x) => ({ ...x, createdAt: date(x.createdAt) }))));
  await db.insert(s.users).values(d.users.filter((u) => u.clientId !== null).map(userRow));
  await insertChunked(d.memberships, (c) => db.insert(s.memberships).values(c.map((x) => ({ ...x, createdAt: date(x.createdAt) }))));
  await insertChunked(d.payments, (c) => db.insert(s.payments).values(c.map((x) => ({ ...x, createdAt: date(x.createdAt) }))));
  await insertChunked(d.classes, (c) => db.insert(s.classes).values(c));
  await insertChunked(d.attendance, (c) => db.insert(s.attendance).values(c.map((x) => ({ ...x, markedAt: date(x.markedAt) }))));
  if (d.audit.length) await insertChunked(d.audit, (c) => db.insert(s.auditLog).values(c.map((x) => ({ ...x, at: date(x.at) }))));

  await conn.end();
  return {
    users: d.users.length,
    clients: d.clients.length,
    memberships: d.memberships.length,
    payments: d.payments.length,
    classes: d.classes.length,
    attendance: d.attendance.length,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  seedDatabase()
    .then((n) => console.log('[db] demo ma’lumotlar yozildi:', n))
    .catch((e) => {
      console.error('[db] seed xatosi:', e.cause?.message ?? e.message);
      process.exit(1);
    });
}
