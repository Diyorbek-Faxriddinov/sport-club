import { createApp } from './app';
import { config } from './config';
import { pool } from './db/client';

const server = createApp().listen(config.port, () => {
  console.log(`[api] http://localhost:${config.port}/api  (${config.env}, DB: ${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database})`);
});

function shutdown(signal: string) {
  console.log(`[api] ${signal} — to'xtatilmoqda…`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
