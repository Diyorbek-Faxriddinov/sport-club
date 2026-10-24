import type * as T from '@sportklub/shared';
import { addDays, attendanceInputSchema, classInputSchema } from '@sportklub/shared';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { db, rows } from '../db/client';
import { attendance, classes, clients, groups } from '../db/schema';
import { audit } from '../lib/audit';
import { allow, me } from '../lib/auth';
import { todayISO } from '../lib/format';
import { HttpError, idParam, notFound, validate } from '../lib/http';
import { inList, loadRoster, loadSessions, whereAll } from '../services/read';
import { ensureCoach } from './catalog';

export const classesRouter = Router();

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const listQuery = z.object({
  from: isoDate,
  to: isoDate,
  groupId: z.coerce.number().int().positive().optional(),
  coachId: z.coerce.number().int().positive().optional(),
});

async function getSession(id: number) {
  const [s] = await loadSessions({ where: sql`c.id = ${id}` });
  if (!s) throw notFound("Mashg'ulot");
  return s;
}

/** Murabbiy faqat o'ziga biriktirilgan mashg'ulot bilan ishlay oladi */
async function ownSession(req: Request, id: number) {
  const s = await getSession(id);
  const user = me(req);
  if (user.role === 'coach' && s.coachId !== user.id) throw new HttpError(403, "Bu mashg'ulot sizga biriktirilmagan");
  return s;
}

classesRouter.get('/', allow('schedule.view'), async (req, res) => {
  const q = validate(listQuery, req.query);
  const user = me(req);
  let { groupId, coachId } = q;
  if (user.role === 'coach') coachId = user.id;
  if (user.role === 'client') {
    // Mijoz faqat o'z guruhining jadvalini ko'radi
    const [c] = user.clientId ? await db.select({ groupId: clients.groupId }).from(clients).where(eq(clients.id, user.clientId)) : [];
    if (!c?.groupId) {
      res.json([]);
      return;
    }
    groupId = c.groupId;
  }
  res.json(
    await loadSessions({
      where: whereAll([
        sql`c.date BETWEEN ${q.from} AND ${q.to}`,
        groupId !== undefined && sql`c.group_id = ${groupId}`,
        coachId !== undefined && sql`c.coach_id = ${coachId}`,
      ]),
    }),
  );
});

interface ConflictRow {
  id: number;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  coachId: number;
  room: string | null;
  groupId: number | null;
  groupName: string | null;
}

/** Murabbiy, zal yoki guruh bo'yicha vaqt to'qnashuvlari (FR-11) */
async function findConflicts(v: T.ClassInput, dates: string[], ignoreId?: number): Promise<string[]> {
  const list = await rows<ConflictRow>(
    sql`SELECT c.id, c.title, c.date, TIME_FORMAT(c.start_time, '%H:%i') AS startTime, TIME_FORMAT(c.end_time, '%H:%i') AS endTime,
        c.coach_id AS coachId, c.room, c.group_id AS groupId, g.name AS groupName
      FROM classes c LEFT JOIN training_groups g ON g.id = c.group_id
      WHERE c.date IN (${sql.join(
        dates.map((d) => sql`${d}`),
        sql`, `,
      )}) AND c.start_time < ${v.endTime} AND c.end_time > ${v.startTime} AND c.id <> ${ignoreId ?? 0}
      ORDER BY c.date, c.start_time`,
  );
  const out: string[] = [];
  for (const c of list) {
    const when = `${c.date} ${c.startTime}–${c.endTime}`;
    if (c.coachId === v.coachId) out.push(`Murabbiy band: «${c.title}» (${when})`);
    else if (v.room && c.room === v.room) out.push(`${c.room} band: «${c.title}» (${when})`);
    else if (v.groupId && c.groupId === v.groupId) out.push(`${c.groupName} guruhida boshqa mashg'ulot: «${c.title}» (${when})`);
  }
  return out;
}

async function checkClassInput(v: T.ClassInput) {
  await ensureCoach(v.coachId);
  if (v.groupId && !(await db.select({ id: groups.id }).from(groups).where(eq(groups.id, v.groupId))).length) throw notFound('Guruh');
}

classesRouter.post('/', allow('schedule.manage'), async (req, res) => {
  const v = validate(classInputSchema, req.body);
  await checkClassInput(v);
  const dates = Array.from({ length: v.repeatWeeks + 1 }, (_, i) => addDays(v.date, i * 7));
  const conflicts = await findConflicts(v, dates);
  if (conflicts.length && !v.force) throw new HttpError(409, "Jadvalda to'qnashuv bor", { conflict: true, conflicts });

  const ids = await db.transaction(async (tx) => {
    const created: number[] = [];
    for (const date of dates) {
      const [{ id }] = await tx
        .insert(classes)
        .values({ title: v.title, date, startTime: v.startTime, endTime: v.endTime, groupId: v.groupId, coachId: v.coachId, room: v.room, capacity: v.capacity })
        .$returningId();
      created.push(id);
    }
    await audit(me(req).id, 'create', 'class', created[0]!, dates.length > 1 ? `${v.title} — ${dates.length} ta (har hafta)` : `${v.title} — ${v.date} ${v.startTime}`, tx);
    return created;
  });
  res.status(201).json(await loadSessions({ where: sql`c.id IN (${inList(ids)})` }));
});

classesRouter.put('/:id', allow('schedule.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  await getSession(id);
  const v = validate(classInputSchema, req.body);
  await checkClassInput(v);
  const conflicts = await findConflicts(v, [v.date], id);
  if (conflicts.length && !v.force) throw new HttpError(409, "Jadvalda to'qnashuv bor", { conflict: true, conflicts });
  await db
    .update(classes)
    .set({ title: v.title, date: v.date, startTime: v.startTime, endTime: v.endTime, groupId: v.groupId, coachId: v.coachId, room: v.room, capacity: v.capacity })
    .where(eq(classes.id, id));
  await audit(me(req).id, 'update', 'class', id, `${v.title} — ${v.date} ${v.startTime}`);
  res.json(await getSession(id));
});

classesRouter.delete('/:id', allow('schedule.manage'), async (req, res) => {
  const id = idParam(req.params.id);
  const s = await getSession(id);
  // Davomat belgilari FK orqali (ON DELETE CASCADE) o'chadi
  await db.delete(classes).where(eq(classes.id, id));
  await audit(me(req).id, 'delete', 'class', id, `${s.title} — ${s.date} ${s.startTime}`);
  res.status(204).end();
});

classesRouter.get('/:id/roster', allow('attendance.mark'), async (req, res) => {
  res.json(await loadRoster(await ownSession(req, idParam(req.params.id))));
});

classesRouter.put('/:id/attendance', allow('attendance.mark'), async (req, res) => {
  const id = idParam(req.params.id);
  const session = await ownSession(req, id);
  if (session.date > todayISO()) throw new HttpError(422, "Kelajakdagi mashg'ulot uchun davomat belgilab bo'lmaydi");
  const v = validate(attendanceInputSchema, req.body);
  const user = me(req);
  const allowed = new Set((await loadRoster(session)).entries.map((e) => e.clientId));

  const changed = await db.transaction(async (tx) => {
    const existing = new Map(
      (await tx.select().from(attendance).where(eq(attendance.classId, id)).for('update')).map((a) => [a.clientId, a]),
    );
    const toDelete: number[] = [];
    let n = 0;
    for (const r of v.records) {
      if (!allowed.has(r.clientId)) continue;
      const cur = existing.get(r.clientId);
      if (r.status === null) {
        if (cur) {
          toDelete.push(cur.id);
          n++;
        }
      } else if (cur) {
        if (cur.status !== r.status) {
          await tx.update(attendance).set({ status: r.status, markedById: user.id, markedAt: new Date() }).where(eq(attendance.id, cur.id));
          n++;
        }
      } else {
        await tx.insert(attendance).values({ classId: id, clientId: r.clientId, status: r.status, markedById: user.id, markedAt: new Date() });
        existing.set(r.clientId, { id: 0, classId: id, clientId: r.clientId, status: r.status, markedById: user.id, markedAt: new Date() });
        n++;
      }
    }
    if (toDelete.length) await tx.delete(attendance).where(and(eq(attendance.classId, id), inArray(attendance.id, toDelete)));
    if (n) await audit(user.id, 'attendance', 'class', id, `${session.title} (${session.date}) — ${n} ta belgi`, tx);
    return n;
  });

  res.json(await loadRoster(changed ? await getSession(id) : session));
});
