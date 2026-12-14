/**
 * Integratsion testlar: haqiqiy MySQL test bazasi + Express server + frontendning HTTP klienti.
 * Frontend aynan shu klient orqali ishlaydi, shuning uchun bu testlar "kontrakt" testi hamdir.
 *
 * Ishga tushirish: npm test -w @sportklub/api   (baza: <DB_NAME>_test, har safar qayta yaratiladi)
 */
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.DB_NAME = `${process.env.DB_NAME ?? 'sportklub'}_test`;

const { runMigrations } = await import('../src/db/migrate');
const { seedDatabase } = await import('../src/db/seed');
const { createApp } = await import('../src/app');
const { pool } = await import('../src/db/client');
const shared = await import('@sportklub/shared');
const { createHttpApi } = await import('../../web/src/api/http');

type ApiErr = Error & { status: number; data?: { conflict?: boolean; conflicts?: string[]; issues?: unknown[] } };

let token: string | null = null;
let baseUrl = '';
let server: ReturnType<ReturnType<typeof createApp>['listen']>;
// Bazaviy manzil server tasodifiy portda ishga tushgach ma'lum bo'ladi
let client: ReturnType<typeof createHttpApi>;

const today = shared.todayISO();

async function as(username: string, password: string) {
  token = null;
  const s = await client.auth.login({ username, password });
  token = s.token;
  return s.user;
}

async function rejects(p: Promise<unknown>, status: number): Promise<ApiErr> {
  try {
    await p;
  } catch (e) {
    const err = e as ApiErr;
    assert.equal(err.status, status, `kutilgan ${status}, keldi ${err.status}: ${err.message}`);
    return err;
  }
  assert.fail(`${status} xatosi kutilgan edi, lekin so'rov muvaffaqiyatli bo'ldi`);
}

before(async () => {
  await runMigrations();
  await seedDatabase();
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  client = createHttpApi(baseUrl, { getToken: () => token, onUnauthorized: () => (token = null) });
});

after(async () => {
  await new Promise((r) => server.close(r));
  await pool.end();
});

describe('HTTP darajasi', () => {
  it('health — ochiq', async () => {
    const r = await fetch(`${baseUrl}/health`);
    assert.equal(r.status, 200);
  });
  it("noma'lum endpoint → 404", async () => {
    await as('admin', 'admin123');
    const r = await fetch(`${baseUrl}/yoq`, { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(r.status, 404);
  });
  it("noto'g'ri JSON → 400", async () => {
    const r = await fetch(`${baseUrl}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{buzuq' });
    assert.equal(r.status, 400);
  });
  it('soxta token → 401', async () => {
    const r = await fetch(`${baseUrl}/clients`, { headers: { Authorization: 'Bearer soxta.token.qiymat' } });
    assert.equal(r.status, 401);
  });
  it('xavfsizlik sarlavhalari (helmet)', async () => {
    const r = await fetch(`${baseUrl}/health`);
    assert.equal(r.headers.get('x-powered-by'), null);
    assert.ok(r.headers.get('x-content-type-options'));
  });
});

describe('Autentifikatsiya', () => {
  it("noto'g'ri parol → 401 va qolgan urinishlar", async () => {
    token = null;
    const e = await rejects(client.auth.login({ username: 'admin', password: 'xato' }), 401);
    assert.match(e.message, /Yana 4 ta urinish/);
  });
  it('tokensiz so‘rov → 401', async () => {
    token = null;
    await rejects(client.clients.list({}), 401);
  });
  it('kirish: parol xeshi qaytmaydi, /me ishlaydi', async () => {
    const u = await as('admin', 'admin123');
    assert.equal(u.role, 'admin');
    assert.ok(!('password' in u) && !('passwordHash' in u));
    assert.equal((await client.auth.me()).username, 'admin');
  });
  it('5 xato urinish → 429 blok (bazada saqlanadi)', async () => {
    token = null;
    for (let i = 0; i < 5; i++) await client.auth.login({ username: 'sardor', password: 'x' }).catch(() => {});
    await rejects(client.auth.login({ username: 'sardor', password: 'murabbiy123' }), 429);
  });
  it("parolni o'zgartirish", async () => {
    await as('egasi', 'egasi123');
    await rejects(client.auth.changePassword({ currentPassword: 'xato', newPassword: 'yangi123', confirmPassword: 'yangi123' }), 422);
    await client.auth.changePassword({ currentPassword: 'egasi123', newPassword: 'yangi123', confirmPassword: 'yangi123' });
    await as('egasi', 'yangi123');
    await client.auth.changePassword({ currentPassword: 'yangi123', newPassword: 'egasi123', confirmPassword: 'egasi123' });
  });
});

describe('Administrator', () => {
  before(async () => {
    await as('admin', 'admin123');
  });

  it('dashboard', async () => {
    const s = await client.dashboard.summary();
    assert.ok(s.kpis.activeMembers > 0);
    assert.equal(s.revenueTrend.length, 6);
    assert.equal(s.statusBreakdown.reduce((a, b) => a + b.count, 0), 58);
    assert.ok(s.recentPayments.length > 0);
  });

  it("mijozlar: ro'yxat, filtr, qidiruv, batafsil", async () => {
    const list = await client.clients.list({ pageSize: 5 });
    assert.equal(list.total, 58);
    assert.equal(list.items.length, 5);
    const active = await client.clients.list({ status: 'active', pageSize: 100 });
    assert.ok(active.items.length > 0 && active.items.every((c) => c.status === 'active'));
    assert.ok((await client.clients.list({ search: '111 22' })).items.some((c) => c.id === 1));
    assert.ok((await client.clients.list({ search: 'diyor' })).items.some((c) => c.id === 1));
    const d = await client.clients.get(1);
    assert.equal(d.fullName, 'Diyorbek Faxriddinov');
    assert.equal(d.status, 'active');
    assert.ok(d.memberships.length > 0 && d.attendance.length > 0);
    await rejects(client.clients.get(99999), 404);
  });

  let newClientId = 0;
  it('mijoz yaratish: validatsiya, takroriy telefon, normallashtirish', async () => {
    await rejects(client.clients.create({ fullName: 'Te', phone: '123' } as never), 422);
    await rejects(client.clients.create({ fullName: 'Test Mijoz', phone: '+998 90 111 22 33' } as never), 409);
    const c = await client.clients.create({ fullName: 'Test Mijoz', phone: '901234567', groupId: '1', gender: 'male', birthDate: '', note: '' } as never);
    assert.equal(c.phone, '+998 90 123 45 67');
    assert.equal(c.status, 'none');
    assert.equal(c.groupName, 'Fitnes-A');
    newClientId = c.id;
    const u = await client.clients.update(c.id, { fullName: 'Test Mijozov', phone: '901234567', groupId: null, gender: null, birthDate: null, note: 'izoh' });
    assert.equal(u.fullName, 'Test Mijozov');
    assert.equal(u.groupId, null);
  });

  let membershipId = 0;
  it('abonement: yaratish + to‘lov, ustma-ust, sanalar, o‘chirish qoidasi', async () => {
    const plans = await client.plans.list();
    const oylik = plans.find((p) => p.name === 'Oylik')!;
    const m = await client.memberships.create({
      clientId: newClientId, planId: oylik.id, startDate: today, endDate: shared.addDays(today, 29), price: oylik.price, recordPayment: true, paymentMethod: 'card',
    });
    assert.equal(m.status, 'active');
    assert.equal(m.paidAmount, oylik.price);
    assert.equal(m.daysLeft, 30);
    membershipId = m.id;
    await rejects(client.memberships.create({ clientId: newClientId, planId: oylik.id, startDate: shared.addDays(today, 5), endDate: shared.addDays(today, 34), price: 1 } as never), 409);
    await rejects(client.memberships.create({ clientId: newClientId, planId: oylik.id, startDate: today, endDate: shared.addDays(today, -1), price: 1 } as never), 422);
    await rejects(client.memberships.remove(m.id), 409);
    const listed = await client.memberships.list({ search: 'Test Mijozov' });
    assert.equal(listed.total, 1);
  });

  it("to'lovli mijozni o'chirib bo'lmaydi", async () => {
    await rejects(client.clients.remove(newClientId), 409);
  });

  it("jadval: to'qnashuv → 409, force, takrorlash", async () => {
    const week = await client.classes.list({ from: shared.startOfWeek(today), to: shared.addDays(shared.startOfWeek(today), 6) });
    assert.ok(week.length > 5);
    const fa = week.find((c) => c.groupId) ?? week[0]!;
    const e = await rejects(
      client.classes.create({ title: 'Test', date: fa.date, startTime: fa.startTime, endTime: fa.endTime, coachId: fa.coachId, groupId: null, room: null, capacity: null, repeatWeeks: 0 }),
      409,
    );
    assert.ok(e.data?.conflict && e.data.conflicts!.length > 0);
    assert.match(e.data!.conflicts![0]!, /Murabbiy band/);
    const forced = await client.classes.create({
      title: 'Test', date: fa.date, startTime: fa.startTime, endTime: fa.endTime, coachId: fa.coachId, groupId: null, room: null, capacity: null, repeatWeeks: 2, force: true,
    });
    assert.equal(forced.length, 3);
    await client.classes.remove(forced[2]!.id);
    const coaches = await client.users.coaches();
    const free = coaches.find((c) => c.id !== fa.coachId)!;
    const plain = await client.classes.create({ title: 'Erta yugurish', date: shared.addDays(today, 1), startTime: '05:00', endTime: '05:45', coachId: free.id, groupId: null, room: null, capacity: null, repeatWeeks: 0 });
    assert.equal(plain[0]!.startTime, '05:00');
    await rejects(client.classes.create({ title: 'X', date: today, startTime: '10:00', endTime: '09:00', coachId: free.id } as never), 422);
  });

  it('davomat: belgilash, olib tashlash, kelajakka taqiq', async () => {
    const past = (await client.classes.list({ from: shared.addDays(today, -7), to: shared.addDays(today, -1) })).find((c) => c.groupId)!;
    const roster = await client.classes.roster(past.id);
    assert.ok(roster.entries.length > 0 && roster.editable);
    const target = roster.entries[0]!;
    const saved = await client.classes.saveAttendance(past.id, { records: [{ clientId: target.clientId, status: 'late' }] });
    assert.equal(saved.entries.find((e) => e.clientId === target.clientId)!.status, 'late');
    const cleared = await client.classes.saveAttendance(past.id, { records: [{ clientId: target.clientId, status: null }] });
    assert.equal(cleared.entries.find((e) => e.clientId === target.clientId)!.status, null);
    const future = (await client.classes.list({ from: shared.addDays(today, 2), to: shared.addDays(today, 9) })).find((c) => c.groupId)!;
    await rejects(client.classes.saveAttendance(future.id, { records: [{ clientId: 1, status: 'present' }] }), 422);
  });

  it("to'lovlar: jami, kelajak sanasi, holat", async () => {
    const pays = await client.payments.list({ from: shared.startOfMonth(today), to: today });
    assert.equal(pays.totals.count, pays.total);
    assert.ok(pays.totals.paid > 0);
    await rejects(client.payments.create({ clientId: 1, amount: 100000, method: 'cash', status: 'paid', paidOn: shared.addDays(today, 3) } as never), 422);
    await rejects(client.payments.create({ clientId: 1, membershipId, amount: 1000, method: 'cash', status: 'paid', paidOn: today } as never), 422);
  });

  it('hisobotlar', async () => {
    const r = await client.reports.overview({ from: shared.addMonths(shared.startOfMonth(today), -11), to: today });
    assert.equal(r.revenue.byMonth.length, 12);
    assert.equal(r.attendance.byWeekday.length, 7);
    assert.ok(r.revenue.total > 0 && r.attendance.rate > 0);
    assert.ok(r.attendance.topClients.length > 0);
    const all = await client.reports.overview({});
    assert.ok(all.range.from <= all.range.to);
  });

  it('katalog: tarif va guruh qoidalari', async () => {
    const plans = await client.plans.list();
    await rejects(client.plans.remove(plans.find((p) => p.name === 'Oylik')!.id), 409);
    await rejects(client.plans.create({ name: 'oylik', description: null, durationDays: 30, price: 1, visitLimit: null, color: '#ff5b1f', isActive: true }), 409);
    const p = await client.plans.create({ name: 'Haftalik', description: null, durationDays: 7, price: 100000, visitLimit: null, color: '#ff5b1f', isActive: true });
    assert.equal(p.soldCount, 0);
    await client.plans.remove(p.id);
    await rejects(client.groups.remove(1), 409);
    const g = await client.groups.create({ name: 'Suzish', description: null, color: '#0ea5e9', coachId: null });
    assert.equal(g.clientCount, 0);
    await rejects(client.groups.create({ name: 'Bo‘sh', description: null, color: '#0ea5e9', coachId: 1 }), 422);
    await client.groups.remove(g.id);
  });

  it('xodimlar', async () => {
    const admin = await client.auth.me();
    assert.ok((await client.users.list()).length >= 7);
    await rejects(client.users.update(admin.id, { fullName: admin.fullName, role: 'coach', phone: null, clientId: null, isActive: true, password: null }), 422);
    await rejects(client.users.create({ username: 'yangi_mijoz', fullName: 'Abc Def', role: 'client', phone: null, clientId: null, password: 'mijoz1234' }), 422);
    await rejects(client.users.create({ username: 'mijoz2', fullName: 'Abc Def', role: 'client', phone: null, clientId: 1, password: 'mijoz1234' }), 409);
    const u = await client.users.create({ username: 'kassir', fullName: 'Yangi Kassir', role: 'accountant', phone: '991112233', clientId: null, password: 'kassir123' });
    assert.equal(u.phone, '+998 99 111 22 33');
    await rejects(client.users.create({ username: 'kassir', fullName: 'Takror', role: 'accountant', phone: null, clientId: null, password: 'kassir123' }), 409);
    await client.users.update(u.id, { fullName: u.fullName, role: 'accountant', phone: null, clientId: null, isActive: false, password: null });
    token = null;
    await rejects(client.auth.login({ username: 'kassir', password: 'kassir123' }), 403);
    await as('admin', 'admin123');
  });

  it('audit jurnali', async () => {
    const a = await client.audit.list({});
    assert.ok(a.total > 0 && a.items[0]!.userName);
    const logins = await client.audit.list({ action: 'login' });
    assert.ok(logins.items.every((x) => x.action === 'login'));
  });
});

describe('Rollar va ruxsatlar', () => {
  it("murabbiy: faqat o'z mashg'ulotlari", async () => {
    await as('admin', 'admin123');
    const all = await client.classes.list({ from: shared.addDays(today, -14), to: today });
    const coach = await as('murabbiy', 'murabbiy123');
    const d = await client.dashboard.coach();
    assert.ok(d.groups.length > 0);
    const mine = await client.classes.list({ from: shared.addDays(today, -14), to: today });
    assert.ok(mine.length > 0 && mine.every((c) => c.coachId === coach.id));
    const other = all.find((c) => c.coachId !== coach.id)!;
    await rejects(client.classes.roster(other.id), 403);
    await rejects(client.clients.list({}), 403);
    await rejects(client.dashboard.summary(), 403);
  });

  it("mijoz: portal va faqat o'z guruhi jadvali", async () => {
    await as('mijoz', 'mijoz123');
    const p = await client.portal.me();
    assert.equal(p.client.id, 1);
    assert.ok(p.membership && p.stats.attendanceRate > 0);
    const cls = await client.classes.list({ from: shared.addDays(today, -7), to: shared.addDays(today, 7) });
    assert.ok(cls.length > 0 && cls.every((c) => c.groupId === p.client.groupId));
    await rejects(client.payments.list({}), 403);
    await rejects(client.reports.overview({}), 403);
  });

  it("buxgalter: to'lov qo'sha oladi, mijoz qo'sha olmaydi", async () => {
    await as('buxgalter', 'buxgalter123');
    const p = await client.payments.create({ clientId: 1, membershipId: null, amount: 50000, method: 'cash', status: 'pending', paidOn: today, note: 'test' });
    assert.equal(p.status, 'pending');
    assert.equal(p.createdByName, 'Gulnora Saidova');
    assert.equal((await client.payments.markPaid(p.id)).status, 'paid');
    await client.payments.remove(p.id);
    await rejects(client.clients.create({ fullName: 'Abc Def', phone: '901112244' } as never), 403);
  });

  it("egasi: hisobotlar ha, xodimlar yo'q", async () => {
    await as('egasi', 'egasi123');
    assert.ok((await client.reports.overview({})).clients.total > 0);
    await rejects(client.users.list(), 403);
  });
});

/**
 * 3-topshiriq, 5-band: sifat nazorati (QC). Bu testlar avval yozilib, tuzatishdan OLDIN
 * ishga tushirildi va yiqildi (nuqsonlar), so'ng kod tuzatildi (hisobotdagi 3-jadval).
 */
describe('3-topshiriq: topilgan nuqsonlar (QC)', () => {
  before(async () => {
    await as('admin', 'admin123');
  });

  it("TC-09: kelajakdagi tug'ilgan sana rad etiladi", async () => {
    const e = await rejects(client.clients.create({ fullName: 'Kelajak Mijoz', phone: '935557711', birthDate: shared.addDays(today, 30) } as never), 422);
    assert.match(e.message, /tug'ilgan sana/i);
  });

  it("TC-10: «1 zal» va «1-zal» bitta zal — to'qnashuv aniqlanadi", async () => {
    const week = await client.classes.list({ from: shared.startOfWeek(today), to: shared.addDays(shared.startOfWeek(today), 6) });
    const busy = week.find((c) => c.room === '1-zal')!;
    const coaches = await client.users.coaches();
    // Boshqa murabbiy va guruhsiz — faqat zal bo'yicha to'qnashuv qolishi uchun
    const busyCoaches = new Set(week.filter((c) => c.date === busy.date && shared.timesOverlap(c, busy)).map((c) => c.coachId));
    const free = coaches.find((c) => !busyCoaches.has(c.id))!;
    const e = await rejects(
      client.classes.create({ title: 'Zal testi', date: busy.date, startTime: busy.startTime, endTime: busy.endTime, coachId: free.id, groupId: null, room: '1 zal', capacity: null, repeatWeeks: 0 }),
      409,
    );
    assert.match(e.data!.conflicts![0]!, /1-zal band/);
  });

  it("TC-11: kelajakda mashg'uloti bor murabbiyni o'chirib qo'yib bo'lmaydi", async () => {
    const users = await client.users.list();
    const sardor = users.find((u) => u.username === 'sardor')!;
    await rejects(client.users.update(sardor.id, { fullName: sardor.fullName, role: 'coach', phone: sardor.phone, clientId: null, isActive: false, password: null }), 409);
  });
});

describe('3-topshiriq: Facade + Observer (integratsiya)', () => {
  it('abonement sotilganda audit va mijozga xabarnoma kuzatuvchilar orqali yoziladi', async () => {
    const { notifications } = await import('../src/events');
    await as('admin', 'admin123');
    const c = await client.clients.create({ fullName: 'Pattern Testov', phone: '935551122', groupId: null, gender: null, birthDate: null, note: null });
    const plan = (await client.plans.list()).find((p) => p.name === 'Oylik')!;
    const before = notifications.sent.length;
    const m = await client.memberships.create({ clientId: c.id, planId: plan.id, startDate: today, endDate: shared.addDays(today, 29), price: plan.price, recordPayment: true, paymentMethod: 'cash' });
    assert.equal(notifications.sent.length, before + 1);
    assert.equal(notifications.sent.at(-1)!.phone, '+998 93 555 11 22');
    const log = await client.audit.list({ search: 'Pattern Testov' });
    assert.ok(log.items.some((a) => a.entity === 'membership' && a.entityId === m.id));
    assert.ok(log.items.some((a) => a.entity === 'payment'));
  });
});

/**
 * 4-topshiriq, 4-band: QORA QUTI testlari — «Parol» maydoni (Xodimlar → Akkaunt yaratish).
 * Talab (XT-08): 8–72 bayt (bcrypt 72 baytdan keyingisini e'tiborsiz qoldiradi), kamida bitta harf va bitta raqam.
 * Ekvivalent sinflar: V1 — to'g'ri; I1 — qisqa; I2 — uzun (bayt); I3 — raqamsiz; I4 — harfsiz; I5 — bo'sh.
 */
describe('4-topshiriq: qora quti — parol maydoni (ekvivalent sinflar va chegaralar)', () => {
  let n = 0;
  const create = (password: string) =>
    client.users.create({ username: `pw_test_${Date.now()}_${n++}`, fullName: 'Parol Testov', role: 'accountant', phone: null, clientId: null, password });
  const accepted = async (password: string) => {
    const u = await create(password);
    token = null;
    await client.auth.login({ username: u.username, password }); // yaratilgan parol bilan kirish ishlaydi
    await as('admin', 'admin123');
  };

  before(async () => {
    await as('admin', 'admin123');
  });

  it('P-01: 7 belgi (min − 1) → rad etiladi', async () => void (await rejects(create('abcdef1'), 422)));
  it('P-02: 8 belgi (min) → qabul qilinadi', async () => accepted('abcdefg1'));
  it('P-03: 9 belgi (min + 1) → qabul qilinadi', async () => accepted('abcdefgh1'));
  it('P-04: 40 belgi (to‘g‘ri sinf) → qabul qilinadi', async () => accepted('Sport' + 'klub'.repeat(8) + '2026dek'));
  it('P-05: 72 bayt (max) → qabul qilinadi', async () => accepted('a'.repeat(71) + '1'));
  it('P-06: 73 bayt (max + 1) → rad etiladi', async () => void (await rejects(create('a'.repeat(72) + '1'), 422)));
  it('P-07: raqamsiz (I3) → rad etiladi', async () => void (await rejects(create('abcdefgh'), 422)));
  it('P-08: harfsiz (I4) → rad etiladi', async () => void (await rejects(create('12345678'), 422)));
  it('P-09: bo‘sh (I5) → rad etiladi', async () => void (await rejects(create(''), 422)));
  it('P-10: 37 kirill belgi = 72 bayt (max) → qabul qilinadi', async () => accepted('ж'.repeat(35) + '12'));
  it('P-11: 37 kirill belgi = 73 bayt (max + 1, belgilar soni < 72) → rad etiladi', async () => void (await rejects(create('ж'.repeat(36) + '1'), 422)));
  it('P-12: 80 belgili parol — bcrypt qirqishi (oxiri boshqa parol bilan kirib bo‘lmasligi kerak)', async () => {
    const long = 'Sport1' + 'x'.repeat(74);
    let u: Awaited<ReturnType<typeof create>> | null = null;
    try {
      u = await create(long);
    } catch (e) {
      assert.equal((e as ApiErr).status, 422); // kutilgan xatti-harakat: 72 baytdan uzun parol rad etiladi
      return;
    }
    token = null;
    const other = long.slice(0, 72) + 'BOSHQA_OXIR';
    const ok = await client.auth.login({ username: u.username, password: other }).then(() => true, () => false);
    await as('admin', 'admin123');
    assert.fail(`80 belgili parol qabul qilindi${ok ? ' va oxiri boshqa parol bilan ham kirildi (bcrypt 72 baytdan keyingisini e’tiborsiz qoldirdi)' : ''}`);
  });
});

/** 4-topshiriq, 2-band: in'eksiya hujumlariga qarshi qora quti testlari (OWASP A03) */
describe('4-topshiriq: in’eksiya hujumlari', () => {
  it('S-01: login maydonida SQL-in’eksiya → 401', async () => {
    token = null;
    await rejects(client.auth.login({ username: "admin' OR '1'='1", password: "' OR '1'='1" }), 401);
  });
  it('S-02: mijoz qidiruvida SQL-in’eksiya bajarilmaydi', async () => {
    await as('admin', 'admin123');
    assert.equal((await client.clients.list({ search: "' OR 'a'='a" })).total, 0);
    assert.equal((await client.clients.list({ search: "x%' UNION SELECT password_hash FROM users -- " })).total, 0);
    // Raqamli yuk telefon qidiruviga tushadi: natija «11» qidiruvi bilan aynan bir xil bo'lishi kerak, barcha mijozlar emas.
    // (Testning birinchi versiyasi bu yerda 0 kutgan edi — soxta-ijobiy natija; hisobot, 4.3-band.)
    const injected = await client.clients.list({ search: "' OR '1'='1", pageSize: 100 });
    const digits = await client.clients.list({ search: '11', pageSize: 100 });
    assert.deepEqual(injected.items.map((c) => c.id).sort(), digits.items.map((c) => c.id).sort());
    assert.ok(injected.total < (await client.clients.list({ pageSize: 1 })).total);
  });
  it('S-03: LIKE maxsus belgilari (% va _) oddiy matn sifatida', async () => {
    assert.equal((await client.clients.list({ search: '%' })).total, 0);
    assert.equal((await client.clients.list({ search: '_' })).total, 0);
  });
});

/** Issue #1 (o'zgartirish so'rovi): parol almashganda eski JWT tokenlar bekor qilinishi kerak (STRIDE: Spoofing) */
describe('Issue #1: parol o‘zgarganda eski sessiyalar bekor qilinadi', () => {
  it('o‘z parolini o‘zgartirgach eski token → 401, javobdagi yangi token ishlaydi', async () => {
    await as('egasi', 'egasi123');
    const old = token;
    const r = await client.auth.changePassword({ currentPassword: 'egasi123', newPassword: 'yangi1234', confirmPassword: 'yangi1234' });
    const fresh = (r as { token?: string } | undefined)?.token ?? null;
    token = old;
    const stillValid = await client.auth.me().then(() => true, () => false);
    // parolni asl holiga qaytaramiz (keyingi testlar uchun) — yangi token bo'lmasa qayta kirib
    token = fresh ?? (await client.auth.login({ username: 'egasi', password: 'yangi1234' })).token;
    assert.equal((await client.auth.me()).username, 'egasi');
    const back = await client.auth.changePassword({ currentPassword: 'yangi1234', newPassword: 'egasi123', confirmPassword: 'egasi123' });
    token = (back as { token?: string } | undefined)?.token ?? token;
    assert.equal(stillValid, false, 'parol o‘zgargach eski token hali ham ishlayapti');
    assert.ok(fresh, 'javobda yangi token qaytishi kerak (joriy seans uzilmasligi uchun)');
  });

  it('administrator xodim parolini tiklasa, xodimning eski tokeni → 401', async () => {
    await as('admin', 'admin123');
    const u = await client.users.create({ username: `tv_test_${Date.now()}`, fullName: 'Seans Testov', role: 'accountant', phone: null, clientId: null, password: 'kassir1234' });
    await as(u.username, 'kassir1234');
    const staffToken = token;
    await as('admin', 'admin123');
    await client.users.update(u.id, { fullName: u.fullName, role: 'accountant', phone: null, clientId: null, isActive: true, password: 'yangi5678' });
    token = staffToken;
    const stillValid = await client.auth.me().then(() => true, () => false);
    await as('admin', 'admin123');
    assert.equal(stillValid, false, 'parol tiklangach xodimning eski tokeni hali ham ishlayapti');
  });

  it('parolsiz tahrirlash (ism o‘zgarishi) seansni uzmaydi', async () => {
    await as('admin', 'admin123');
    const u = await client.users.create({ username: `tv_keep_${Date.now()}`, fullName: 'Seans Saqlov', role: 'accountant', phone: null, clientId: null, password: 'kassir1234' });
    await as(u.username, 'kassir1234');
    const staffToken = token;
    await as('admin', 'admin123');
    await client.users.update(u.id, { fullName: 'Seans Saqlov 2', role: 'accountant', phone: null, clientId: null, isActive: true, password: null });
    token = staffToken;
    assert.equal((await client.auth.me()).fullName, 'Seans Saqlov 2');
    await as('admin', 'admin123');
  });
});
