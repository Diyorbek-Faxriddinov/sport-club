# Refaktoringni loyihaga qo'llash (4.3-bo'lim)

1. `rules.ts` ni `packages/shared/src/rules.ts` ga qo'ying.
2. `packages/shared/src/index.ts` ga qator qo'shing: `export * from './rules';`
3. `apps/api/src/services/read.ts` dagi `membershipStatus` funksiyasini o'chirib, uni `@sportklub/shared` dan import qiling (imzo bir xil: `(start, end, today)`).
4. `apps/api/src/routes/memberships.ts`, tranzaksiya ichida:
   ```ts
   const existing = await tx.select({ startDate: memberships.startDate, endDate: memberships.endDate })
     .from(memberships).where(eq(memberships.clientId, v.clientId)).for('update');
   const overlap = findOverlap(existing, v);
   if (overlap) throw fieldError(409, overlapMessage(overlap), 'startDate', OVERLAP_FIELD_MESSAGE);
   ```
   `lte`, `gte` importlari endi kerak bo'lmasa, olib tashlang.
5. `apps/web/src/api/mock/server.ts`, `memberships.create` ichida:
   ```ts
   const overlap = findOverlap(db.memberships.filter((m) => m.clientId === v.clientId), v);
   if (overlap) throw new ApiError(409, overlapMessage(overlap), { issues: [{ path: ['startDate'], message: OVERLAP_FIELD_MESSAGE }] });
   ```
   Mock'dagi `status` yordamchisini `membershipStatus(m.startDate, m.endDate, today)` bilan almashtirish mumkin.
6. `rules.test.ts` ni `apps/api/test/rules.test.ts` ga qo'ying.
7. Tekshiring:
   ```bash
   npm run typecheck
   cd apps/api && npx tsx --test test/rules.test.ts   # 3/3, MySQL shart emas
   cd ../.. && npm test                               # 26/26 bo'lishi kerak
   ```
8. Commit: `refactor(shared): abonement qoidalarini rules.ts ga ko'chirish`
