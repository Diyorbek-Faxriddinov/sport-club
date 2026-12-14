/**
 * 3-topshiriq: dizayn patternlari va sof qoidalar uchun birlik testlari (MySQL shart emas).
 * Ishga tushirish: cd apps/api && npx tsx --test test/patterns.test.ts
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  coachRule,
  detectConflicts,
  findOverlap,
  groupRule,
  membershipStatus,
  normalizeRoom,
  overlapMessage,
  roomRule,
  spansOverlap,
  type ConflictRule,
  type ScheduledClass,
} from '@sportklub/shared';
import { EventBus, NotificationSubscriber, notificationText, type DomainEvent, type NotificationChannel } from '../src/events';

describe('Abonement qoidalari (2-topshiriq refaktoringi)', () => {
  const m = { startDate: '2026-11-01', endDate: '2026-11-30' };

  it('holat: boshlanmagan / faol / tugagan (chegaralar bilan)', () => {
    assert.equal(membershipStatus(m.startDate, m.endDate, '2026-10-31'), 'upcoming');
    assert.equal(membershipStatus(m.startDate, m.endDate, '2026-11-01'), 'active');
    assert.equal(membershipStatus(m.startDate, m.endDate, '2026-11-30'), 'active');
    assert.equal(membershipStatus(m.startDate, m.endDate, '2026-12-01'), 'expired');
  });

  it('ustma-ustlik: chegarada tegish ham ustma-ust hisoblanadi', () => {
    assert.equal(spansOverlap(m, { startDate: '2026-11-30', endDate: '2026-12-29' }), true);
    assert.equal(spansOverlap(m, { startDate: '2026-12-01', endDate: '2026-12-30' }), false);
  });

  it('findOverlap va 409 xabari', () => {
    const found = findOverlap([m], { startDate: '2026-11-06', endDate: '2026-12-05' });
    assert.deepEqual(found, m);
    assert.match(overlapMessage(found!), /2026-12-01 dan boshlang/);
  });
});

describe('Strategy: jadval to‘qnashuvlari', () => {
  const base: ScheduledClass = { title: 'Kechki fitnes', date: '2026-12-02', startTime: '18:00', endTime: '19:00', coachId: 2, room: '1-zal', groupId: 1, groupName: 'Fitnes-A' };

  // V(G) = 5 → 5 ta mustaqil yo'l (hisobot, 6.2-band): 1–4 shu testda, 5 — keyingi testda
  it('to‘qnashuv yo‘q: bo‘sh ro‘yxat, vaqt kesishmaydi, qoidalar yo‘q, hech qaysi qoida mos emas', () => {
    const overlapping = { startTime: '18:30', endTime: '19:30', coachId: 9, room: null, groupId: null };
    assert.deepEqual(detectConflicts([], overlapping), []); // 1-yo'l
    assert.deepEqual(detectConflicts([base], { startTime: '19:00', endTime: '20:00', coachId: 2, room: '1-zal', groupId: 1 }), []); // 2-yo'l
    assert.deepEqual(detectConflicts([base], overlapping, []), []); // 3-yo'l
    assert.deepEqual(detectConflicts([base], overlapping), []); // 4-yo'l
  });

  it('qoidalar tartibi: murabbiy → zal → guruh, har mashg‘ulot uchun bitta xabar', () => {
    const msgs = detectConflicts([base], { startTime: '18:30', endTime: '19:30', coachId: 2, room: '1-zal', groupId: 1 });
    assert.equal(msgs.length, 1);
    assert.match(msgs[0]!, /^Murabbiy band/);
    assert.match(detectConflicts([base], { startTime: '18:30', endTime: '19:30', coachId: 9, room: '1-zal', groupId: 1 })[0]!, /^1-zal band/);
    assert.match(detectConflicts([base], { startTime: '18:30', endTime: '19:30', coachId: 9, room: '2-zal', groupId: 1 })[0]!, /Fitnes-A guruhida/);
  });

  it('zal nomi imlo farqiga sezgir emas (TC-10)', () => {
    assert.equal(normalizeRoom('1 Zal'), normalizeRoom('1-zal'));
    assert.ok(roomRule.check(base, { startTime: '18:00', endTime: '19:00', coachId: 9, room: '1 zal', groupId: null }));
    assert.equal(roomRule.check(base, { startTime: '18:00', endTime: '19:00', coachId: 9, room: null, groupId: null }), null);
  });

  it('yangi qoida qo‘shish uchun detectConflicts o‘zgarmaydi (kengaytirish)', () => {
    const capacityRule: ConflictRule = { name: 'evening', check: (e) => (e.startTime >= '18:00' ? `Kechki vaqt band: ${e.title}` : null) };
    const msgs = detectConflicts([base], { startTime: '18:00', endTime: '19:00', coachId: 9, room: null, groupId: null }, [coachRule, roomRule, groupRule, capacityRule]);
    assert.deepEqual(msgs, ['Kechki vaqt band: Kechki fitnes']);
  });
});

describe('Observer: hodisalar shinasi', () => {
  const sold: DomainEvent = {
    type: 'membership.sold',
    actorId: 1,
    membership: { id: 10, clientId: 1, clientName: 'Test', clientPhone: '+998 90 000 00 00', planName: 'Oylik', startDate: '2026-12-01', endDate: '2026-12-30', price: 350000 },
    payment: { id: 5, amount: 350000, method: 'card' },
  };

  it('barcha kuzatuvchilar obuna tartibida xabardor qilinadi; obunani bekor qilish ishlaydi', async () => {
    const bus = new EventBus();
    const log: string[] = [];
    const off = bus.subscribe({ name: 'a', handle: async (e) => void log.push(`a:${e.type}`) });
    bus.subscribe({ name: 'b', handle: async (e) => void log.push(`b:${e.type}`) });
    await bus.publish(sold, {} as never);
    off();
    await bus.publish(sold, {} as never);
    assert.deepEqual(log, ['a:membership.sold', 'b:membership.sold', 'b:membership.sold']);
    assert.equal(bus.size, 1);
  });

  it('NotificationSubscriber kanalni bilmaydi va kanal xatosi amalni buzmaydi', async () => {
    const delivered: string[] = [];
    const ok: NotificationChannel = { name: 'telegram', send: async (phone, text) => void delivered.push(`${phone}|${text}`) };
    const broken: NotificationChannel = { name: 'sms', send: async () => Promise.reject(new Error('tarmoq yo‘q')) };
    await new NotificationSubscriber(ok).handle(sold);
    assert.equal(delivered.length, 1);
    assert.match(delivered[0]!, /«Oylik» abonementi rasmiylashtirildi/);
    const failing = new NotificationSubscriber(broken);
    await assert.doesNotReject(failing.handle(sold));
    assert.equal(failing.sent.length, 0);
  });

  it('kutilayotgan (to‘lanmagan) to‘lov uchun xabar yuborilmaydi', () => {
    const pending: DomainEvent = { type: 'payment.recorded', actorId: 1, payment: { id: 1, clientId: 1, clientName: 'T', clientPhone: 'x', amount: 1, status: 'pending' } };
    assert.equal(notificationText(pending), null);
  });
});
