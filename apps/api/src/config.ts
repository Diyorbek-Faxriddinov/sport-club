import { z } from 'zod';

// .env bo'lsa yuklaymiz (Node 21.7+); bo'lmasa — muhit o'zgaruvchilari yoki standart qiymatlar
try {
  process.loadEnvFile();
} catch {
  /* .env yo'q */
}

const env = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DB_HOST: z.string().default('127.0.0.1'),
    DB_PORT: z.coerce.number().int().positive().default(3306),
    DB_USER: z.string().default('root'),
    DB_PASSWORD: z.string().default(''),
    DB_NAME: z.string().regex(/^\w+$/, 'DB_NAME faqat harf, raqam va _').default('sportklub_app'),
    JWT_SECRET: z.string().optional(),
    JWT_EXPIRES_IN: z.string().default('8h'),
    LOGIN_IP_MAX_FAILURES: z.coerce.number().int().positive().default(30),
    CORS_ORIGIN: z.string().optional(),
  })
  .parse(process.env);

const DEV_SECRET = 'sportklub-dev-secret-change-me-in-production';

if (env.NODE_ENV === 'production' && (!env.JWT_SECRET || env.JWT_SECRET.length < 32)) {
  throw new Error('Ishlab chiqarishda JWT_SECRET kamida 32 belgidan iborat bo‘lishi shart');
}

export const config = {
  env: env.NODE_ENV,
  port: env.PORT,
  db: { host: env.DB_HOST, port: env.DB_PORT, user: env.DB_USER, password: env.DB_PASSWORD, database: env.DB_NAME },
  jwt: { secret: env.JWT_SECRET || DEV_SECRET, expiresIn: env.JWT_EXPIRES_IN },
  corsOrigin: env.CORS_ORIGIN,
  /** Login bloklash qoidasi (FR: 5 xato urinish → 15 daqiqa) */
  lockout: { attempts: 5, minutes: 15 },
  /** Bitta IP'dan 15 daqiqada shuncha muvaffaqiyatsiz kirish — keyin IP vaqtincha bloklanadi (password spraying) */
  ipLockout: { maxFailures: env.LOGIN_IP_MAX_FAILURES, minutes: 15 },
  bcryptRounds: 10,
};
