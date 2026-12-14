import { ATTENDANCE_STATUSES, GENDERS, PAYMENT_METHODS, PAYMENT_STATUSES, ROLES } from '@sportklub/shared';
import { sql } from 'drizzle-orm';
import { type AnyMySqlColumn, bigint, boolean, char, check, date, datetime, index, int, mysqlEnum, mysqlTable, text, time, unique, varchar } from 'drizzle-orm/mysql-core';

/*
 * Barcha vaqt belgilari UTC da saqlanadi (ulanishda time_zone = '+00:00').
 * Sanalar (DATE) — klubning mahalliy kalendar sanasi.
 * Pul — butun so'm, BIGINT.
 */

const createdAt = () =>
  datetime('created_at', { mode: 'date', fsp: 3 })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP(3)`);

export const users = mysqlTable('users', {
  id: int('id').autoincrement().primaryKey(),
  username: varchar('username', { length: 50 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 100 }).notNull(),
  fullName: varchar('full_name', { length: 100 }).notNull(),
  role: mysqlEnum('role', ROLES).notNull(),
  phone: varchar('phone', { length: 20 }),
  clientId: int('client_id')
    .unique()
    .references((): AnyMySqlColumn => clients.id, { onDelete: 'restrict' }),
  isActive: boolean('is_active').notNull().default(true),
  /** Parol almashganda 1 ga oshadi — eski JWT tokenlar (boshqa `tv` bilan) bekor bo'ladi (Issue #1) */
  tokenVersion: int('token_version').notNull().default(0),
  createdAt: createdAt(),
  lastLoginAt: datetime('last_login_at', { mode: 'date', fsp: 3 }),
});

export const groups = mysqlTable('training_groups', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 50 }).notNull().unique(),
  description: varchar('description', { length: 200 }),
  color: char('color', { length: 7 }).notNull(),
  coachId: int('coach_id').references((): AnyMySqlColumn => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
});

export const clients = mysqlTable(
  'clients',
  {
    id: int('id').autoincrement().primaryKey(),
    fullName: varchar('full_name', { length: 100 }).notNull(),
    phone: varchar('phone', { length: 20 }).notNull().unique(),
    gender: mysqlEnum('gender', GENDERS),
    birthDate: date('birth_date', { mode: 'string' }),
    groupId: int('group_id').references((): AnyMySqlColumn => groups.id, { onDelete: 'set null' }),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [index('clients_full_name_idx').on(t.fullName), index('clients_group_idx').on(t.groupId)],
);

export const plans = mysqlTable(
  'plans',
  {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 50 }).notNull().unique(),
  description: varchar('description', { length: 200 }),
  durationDays: int('duration_days').notNull(),
  price: bigint('price', { mode: 'number' }).notNull(),
  visitLimit: int('visit_limit'),
  color: char('color', { length: 7 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  },
  () => [check('plans_duration_chk', sql`duration_days > 0`), check('plans_price_chk', sql`price >= 0`)],
);

export const memberships = mysqlTable(
  'memberships',
  {
    id: int('id').autoincrement().primaryKey(),
    clientId: int('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    planId: int('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'restrict' }),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    endDate: date('end_date', { mode: 'string' }).notNull(),
    price: bigint('price', { mode: 'number' }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('memberships_client_dates_idx').on(t.clientId, t.startDate, t.endDate),
    index('memberships_dates_idx').on(t.startDate, t.endDate),
    check('memberships_dates_chk', sql`end_date >= start_date`),
  ],
);

export const payments = mysqlTable(
  'payments',
  {
    id: int('id').autoincrement().primaryKey(),
    clientId: int('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'restrict' }),
    membershipId: int('membership_id').references(() => memberships.id, { onDelete: 'set null' }),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    method: mysqlEnum('method', PAYMENT_METHODS).notNull(),
    status: mysqlEnum('status', PAYMENT_STATUSES).notNull(),
    paidOn: date('paid_on', { mode: 'string' }).notNull(),
    note: varchar('note', { length: 300 }),
    createdById: int('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [
    index('payments_paid_on_idx').on(t.paidOn),
    index('payments_client_idx').on(t.clientId),
    index('payments_membership_idx').on(t.membershipId),
    check('payments_amount_chk', sql`amount > 0`),
  ],
);

export const classes = mysqlTable(
  'classes',
  {
    id: int('id').autoincrement().primaryKey(),
    title: varchar('title', { length: 100 }).notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    groupId: int('group_id').references(() => groups.id, { onDelete: 'set null' }),
    coachId: int('coach_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    room: varchar('room', { length: 50 }),
    capacity: int('capacity'),
  },
  (t) => [
    index('classes_date_idx').on(t.date, t.startTime),
    index('classes_coach_date_idx').on(t.coachId, t.date),
    index('classes_group_date_idx').on(t.groupId, t.date),
    check('classes_time_chk', sql`end_time > start_time`),
  ],
);

export const attendance = mysqlTable(
  'attendance',
  {
    id: int('id').autoincrement().primaryKey(),
    classId: int('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    clientId: int('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    status: mysqlEnum('status', ATTENDANCE_STATUSES).notNull(),
    markedById: int('marked_by').references(() => users.id, { onDelete: 'set null' }),
    markedAt: datetime('marked_at', { mode: 'date', fsp: 3 }).notNull(),
  },
  (t) => [unique('attendance_class_client_uq').on(t.classId, t.clientId), index('attendance_client_idx').on(t.clientId)],
);

export const auditLog = mysqlTable(
  'audit_log',
  {
    id: int('id').autoincrement().primaryKey(),
    userId: int('user_id').references(() => users.id, { onDelete: 'set null' }),
    action: varchar('action', { length: 20 }).notNull(),
    entity: varchar('entity', { length: 20 }).notNull(),
    entityId: int('entity_id'),
    summary: varchar('summary', { length: 255 }).notNull(),
    at: datetime('at', { mode: 'date', fsp: 3 }).notNull(),
  },
  (t) => [index('audit_at_idx').on(t.at), index('audit_entity_idx').on(t.entity, t.action)],
);

/** Login bloklash holati — server qayta ishga tushsa ham saqlanadi */
export const loginAttempts = mysqlTable('login_attempts', {
  username: varchar('username', { length: 50 }).primaryKey(),
  count: int('count').notNull(),
  lockedUntil: datetime('locked_until', { mode: 'date', fsp: 3 }).notNull(),
});
