// apps/api/test/rules.test.ts — sof qoidalar uchun birlik testlari (MySQL shart emas)
// Ishga tushirish: cd apps/api && npx tsx --test test/rules.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findOverlap, membershipStatus, overlapMessage, spansOverlap } from '@sportklub/shared';

const m = { startDate: '2026-11-01', endDate: '2026-11-30' };

test('holat: boshlanmagan / faol / tugagan (chegaralar bilan)', () => {
  assert.equal(membershipStatus(m.startDate, m.endDate, '2026-10-31'), 'upcoming');
  assert.equal(membershipStatus(m.startDate, m.endDate, '2026-11-01'), 'active');
  assert.equal(membershipStatus(m.startDate, m.endDate, '2026-11-30'), 'active');
  assert.equal(membershipStatus(m.startDate, m.endDate, '2026-12-01'), 'expired');
});

test('ustma-ustlik: chegarada tegish ham ustma-ust hisoblanadi', () => {
  assert.equal(spansOverlap(m, { startDate: '2026-11-30', endDate: '2026-12-29' }), true);
  assert.equal(spansOverlap(m, { startDate: '2026-12-01', endDate: '2026-12-30' }), false);
  assert.equal(spansOverlap(m, { startDate: '2026-10-01', endDate: '2026-10-31' }), false);
});

test('findOverlap va xabar API testidagi holatga mos', () => {
  const found = findOverlap([m], { startDate: '2026-11-06', endDate: '2026-12-05' });
  assert.deepEqual(found, m);
  assert.match(overlapMessage(found!), /2026-12-01 dan boshlang/);
  assert.equal(findOverlap([m], { startDate: '2026-12-01', endDate: '2026-12-30' }), undefined);
});
