import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import mysql from 'mysql2/promise';
import { fileURLToPath } from 'node:url';
import { config } from '../config';

const MIGRATIONS = fileURLToPath(new URL('../../drizzle', import.meta.url));

/** Bazani (bo'lmasa) yaratadi va barcha migratsiyalarni qo'llaydi */
export async function runMigrations(database = config.db.database) {
  const { database: _db, ...server } = config.db;
  const admin = await mysql.createConnection(server);
  await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`);
  await admin.end();

  const conn = await mysql.createConnection({ ...server, database, timezone: 'Z', multipleStatements: false });
  await conn.query("SET time_zone = '+00:00'");
  await migrate(drizzle(conn), { migrationsFolder: MIGRATIONS });
  await conn.end();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  runMigrations()
    .then(() => console.log(`[db] migratsiyalar qo'llandi: ${config.db.database}`))
    .catch((e) => {
      console.error('[db] migratsiya xatosi:', e.cause?.message ?? e.message);
      process.exit(1);
    });
}
