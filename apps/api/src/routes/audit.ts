import type * as T from '@sportklub/shared';
import { sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { rows } from '../db/client';
import { allow } from '../lib/auth';
import { isoReq, likeEscape } from '../lib/format';
import { validate } from '../lib/http';
import { count, paginate, whereAll } from '../services/read';

export const auditRouter = Router();

const listQuery = z.object({
  search: z.string().trim().max(100).optional(),
  entity: z.enum(['user', 'client', 'membership', 'payment', 'class', 'plan', 'group', 'session']).optional(),
  action: z.enum(['login', 'create', 'update', 'delete', 'attendance']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});

auditRouter.get('/', allow('audit.view'), async (req, res) => {
  const q = validate(listQuery, req.query);
  const like = q.search ? `%${likeEscape(q.search)}%` : null;
  const where = whereAll([
    !!q.entity && sql`al.entity = ${q.entity}`,
    !!q.action && sql`al.action = ${q.action}`,
    !!like && sql`(al.summary LIKE ${like} OR u.full_name LIKE ${like})`,
  ]);
  const from = sql`FROM audit_log al LEFT JOIN users u ON u.id = al.user_id WHERE ${where}`;
  const [total, list] = await Promise.all([
    count(sql`SELECT COUNT(*) AS n ${from}`),
    rows<Omit<T.AuditEntry, 'at' | 'userName'> & { at: string | Date; userName: string | null }>(
      sql`SELECT al.id, al.user_id AS userId, u.full_name AS userName, u.role AS userRole, al.action, al.entity, al.entity_id AS entityId, al.summary, al.at
        ${from} ORDER BY al.at DESC, al.id DESC LIMIT ${sql.raw(String(q.pageSize))} OFFSET ${sql.raw(String((q.page - 1) * q.pageSize))}`,
    ),
  ]);
  const items: T.AuditEntry[] = list.map((a) => ({ ...a, userName: a.userName ?? 'Tizim', at: isoReq(a.at) }));
  res.json(paginate(items, total, q.page, q.pageSize));
});
