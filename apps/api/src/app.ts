import { sql } from 'drizzle-orm';
import express, { Router } from 'express';
import helmet from 'helmet';
import { config } from './config';
import { db } from './db/client';
import { authenticate } from './lib/auth';
import { errorHandler, notFoundHandler } from './lib/http';
import { auditRouter } from './routes/audit';
import { authRouter } from './routes/auth';
import { groupsRouter, plansRouter } from './routes/catalog';
import { classesRouter } from './routes/classes';
import { clientsRouter } from './routes/clients';
import { dashboardRouter } from './routes/dashboard';
import { membershipsRouter } from './routes/memberships';
import { paymentsRouter } from './routes/payments';
import { portalRouter } from './routes/portal';
import { reportsRouter } from './routes/reports';
import { usersRouter } from './routes/users';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  if (config.corsOrigin) {
    const origin = config.corsOrigin;
    app.use((req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  const api = Router();

  // Ochiq yo'llar
  api.get('/health', async (_req, res) => {
    await db.execute(sql`SELECT 1`);
    res.json({ ok: true, time: new Date().toISOString() });
  });
  api.use('/auth', authRouter);

  // Quyidagilarning barchasi token talab qiladi; rol ruxsatlari har bir yo'lda alohida
  api.use(authenticate);
  api.use('/dashboard', dashboardRouter);
  api.use('/clients', clientsRouter);
  api.use('/memberships', membershipsRouter);
  api.use('/plans', plansRouter);
  api.use('/groups', groupsRouter);
  api.use('/classes', classesRouter);
  api.use('/payments', paymentsRouter);
  api.use('/reports', reportsRouter);
  api.use('/users', usersRouter);
  api.use('/audit', auditRouter);
  api.use('/portal', portalRouter);

  app.use('/api', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
