import type { AuditAction, AuditEntity } from '@sportklub/shared';
import type { Executor } from '../db/client';
import { db } from '../db/client';
import { auditLog } from '../db/schema';

/** Audit jurnaliga yozuv (FR-22). Tranzaksiya ichida chaqirilsa — o'sha tranzaksiyaga kiradi. */
export async function audit(
  userId: number | null,
  action: AuditAction,
  entity: AuditEntity,
  entityId: number | null,
  summary: string,
  ex: Executor = db,
) {
  await ex.insert(auditLog).values({ userId, action, entity, entityId, summary: summary.slice(0, 255), at: new Date() });
}
