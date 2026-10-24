import type { SQL } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { config } from '../config';
import * as schema from './schema';

export const pool = mysql.createPool({
  ...config.db,
  connectionLimit: 10,
  timezone: 'Z',
  dateStrings: ['DATE'],
  decimalNumbers: true,
  supportBigNumbers: true,
  charset: 'utf8mb4',
});

// Har bir ulanishda UTC — CURRENT_TIMESTAMP va JS Date bir xil vaqt zonasida bo'lsin
pool.pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

export const db = drizzle(pool, { schema, mode: 'default' });

export type DB = typeof db;
export type Tx = Parameters<Parameters<DB['transaction']>[0]>[0];
export type Executor = DB | Tx;

/** Xom SQL (drizzle `sql` shabloni, parametrlar xavfsiz bog'lanadi) → qatorlar */
export async function rows<T>(query: SQL, ex: Executor = db): Promise<T[]> {
  const [result] = (await ex.execute(query)) as unknown as [T[]];
  return result;
}

export async function one<T>(query: SQL, ex: Executor = db): Promise<T | undefined> {
  return (await rows<T>(query, ex))[0];
}
