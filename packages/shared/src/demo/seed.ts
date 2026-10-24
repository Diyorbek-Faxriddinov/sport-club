import { addDays, parseISODate, startOfWeek, todayISO, weekdayIndex, type ISODate } from '../dates';
import { normalizePhone } from '../schemas';
import type { AttendanceStatus, Gender, PaymentMethod } from '../types';
import type { AttendanceRow, AuditRow, ClassRow, ClientRow, DemoData, GroupRow, MembershipRow, PaymentRow, PlanRow, UserRow } from './rows';

/** Takrorlanuvchi tasodifiy sonlar (mulberry32) — demo har safar bir xil ko'rinadi */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MALE = ['Jasur', 'Sardor', 'Bekzod', 'Otabek', 'Javohir', 'Shohruh', 'Akmal', 'Doniyor', 'Sherzod', "Ulug'bek", 'Islom', 'Bobur', 'Farrux', 'Jamshid', 'Temur', 'Nodir', 'Asadbek', 'Abdulloh', 'Muhammadali', 'Behruz', 'Sanjar', 'Elyor'];
const FEMALE = ['Madina', 'Sevara', 'Malika', 'Nilufar', 'Zarina', 'Shahzoda', 'Kamola', 'Mohinur', 'Feruza', 'Laylo', 'Munisa', 'Durdona', 'Nigora', 'Charos', 'Sabina'];
const LAST = ['Karimov', 'Rahimov', 'Yusupov', 'Tursunov', 'Aliyev', 'Ismoilov', 'Nazarov', 'Sobirov', 'Xolmatov', 'Ergashev', 'Hasanov', 'Abdullayev', 'Mirzayev', 'Usmonov', 'Saidov', "Jo'rayev", 'Rustamov', 'Toshmatov', 'Islomov', 'Normatov'];

/** Sana + vaqt; bugungi yozuvlar kelajakka tushib qolmasin */
const iso = (d: ISODate, h = 10, m = 0) => {
  const x = parseISODate(d);
  x.setHours(h, m, 0, 0);
  const now = Date.now();
  return (x.getTime() > now ? new Date(now - (h * 7 + m) * 60_000) : x).toISOString();
};

/** Bugungi sanaga nisbatan realistik demo ma'lumotlar (har safar bir xil natija) */
export function createDemoData(): DemoData {
  const r = rng(20261025);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]!;
  const int = (min: number, max: number) => min + Math.floor(r() * (max - min + 1));
  const today = todayISO();
  const now = new Date().toISOString();

  /* ── Xodimlar ── */
  const staff: [string, string, string, UserRow['role'], string][] = [
    ['admin', 'admin123', 'Kamola Ismoilova', 'admin', '+998 90 100 10 10'],
    ['murabbiy', 'murabbiy123', 'Azizbek Rahimov', 'coach', '+998 91 200 20 20'],
    ['dilnoza', 'murabbiy123', 'Dilnoza Yusupova', 'coach', '+998 93 300 30 30'],
    ['sardor', 'murabbiy123', 'Sardor Qodirov', 'coach', '+998 94 400 40 40'],
    ['egasi', 'egasi123', 'Rustam Nazarov', 'owner', '+998 97 500 50 50'],
    ['buxgalter', 'buxgalter123', 'Gulnora Saidova', 'accountant', '+998 99 600 60 60'],
  ];
  const users: UserRow[] = staff.map(([username, password, fullName, role, phone], i) => ({
    id: i + 1,
    username,
    password,
    fullName,
    role,
    phone,
    clientId: null,
    isActive: true,
    createdAt: iso(addDays(today, -400)),
    lastLoginAt: null,
  }));
  const coachId = (u: string) => users.find((x) => x.username === u)!.id;

  /* ── Tariflar ── */
  const plans: PlanRow[] = [
    { id: 1, name: 'Oylik', description: '30 kun davomida cheksiz tashrif', durationDays: 30, price: 350_000, visitLimit: null, color: '#ff5b1f', isActive: true },
    { id: 2, name: "12 mashg'ulot", description: "30 kun ichida 12 ta mashg'ulot", durationDays: 30, price: 250_000, visitLimit: 12, color: '#0ea5e9', isActive: true },
    { id: 3, name: '3 oylik', description: '90 kun cheksiz, 15% tejamkor', durationDays: 90, price: 900_000, visitLimit: null, color: '#8b5cf6', isActive: true },
    { id: 4, name: 'Yillik', description: "365 kun cheksiz — eng foydali tarif", durationDays: 365, price: 3_200_000, visitLimit: null, color: '#10b981', isActive: true },
  ];
  const planWeights = [0.5, 0.2, 0.22, 0.08];
  const pickPlan = () => {
    let x = r();
    for (let i = 0; i < plans.length; i++) {
      x -= planWeights[i]!;
      if (x <= 0) return plans[i]!;
    }
    return plans[0]!;
  };

  /* ── Guruhlar va haftalik jadval ── */
  const groupDefs = [
    { name: 'Fitnes-A', color: '#ff5b1f', coach: 'murabbiy', days: [0, 2, 4], start: '18:00', end: '19:00', room: '1-zal', title: 'Kechki fitnes', description: "Kuch va chidamlilik, o'rta daraja" },
    { name: 'Fitnes-B', color: '#6366f1', coach: 'dilnoza', days: [1, 3, 5], start: '09:00', end: '10:00', room: '1-zal', title: 'Ertalabki fitnes', description: "Yangi boshlovchilar uchun" },
    { name: 'Boks', color: '#ef4444', coach: 'sardor', days: [0, 2, 4], start: '19:30', end: '21:00', room: 'Ring', title: 'Boks', description: 'Texnika, sparring va kardio' },
    { name: 'Yoga', color: '#10b981', coach: 'dilnoza', days: [1, 3, 6], start: '07:00', end: '08:00', room: '2-zal', title: 'Yoga', description: "Moslashuvchanlik va nafas" },
    { name: 'Krossfit', color: '#f59e0b', coach: 'murabbiy', days: [1, 3, 5], start: '19:00', end: '20:00', room: '2-zal', title: 'Krossfit', description: 'Yuqori intensivlikdagi WOD' },
  ];
  const groups: GroupRow[] = groupDefs.map((g, i) => ({
    id: i + 1,
    name: g.name,
    description: g.description,
    color: g.color,
    coachId: coachId(g.coach),
    createdAt: iso(addDays(today, -380)),
  }));

  /* ── Mijozlar ── */
  const clients: ClientRow[] = [];
  const usedPhones = new Set<string>();
  const phone = () => {
    for (;;) {
      const p = normalizePhone(`${pick(['90', '91', '93', '94', '95', '97', '98', '99', '33', '88'])}${int(1000000, 9999999)}`)!;
      if (!usedPhones.has(p)) {
        usedPhones.add(p);
        return p;
      }
    }
  };
  clients.push({
    id: 1,
    fullName: 'Diyorbek Faxriddinov',
    phone: '+998 90 111 22 33',
    gender: 'male',
    birthDate: '2003-04-17',
    groupId: 1,
    note: 'Mobil ilovadan foydalanuvchi demo mijoz',
    createdAt: iso(addDays(today, -210)),
  });
  usedPhones.add('+998 90 111 22 33');
  for (let id = 2; id <= 58; id++) {
    const gender: Gender = r() < 0.62 ? 'male' : 'female';
    const first = gender === 'male' ? pick(MALE) : pick(FEMALE);
    const last = pick(LAST) + (gender === 'female' ? 'a' : '');
    // Yaqin oylarda ko'proq yangi mijoz — klub o'sib bormoqda
    const created = addDays(today, -Math.floor(340 * (1 - Math.sqrt(r()))));
    clients.push({
      id,
      fullName: `${first} ${last}`,
      phone: phone(),
      gender,
      birthDate: `${int(1975, 2009)}-${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`,
      groupId: r() < 0.93 ? (gender === 'female' && r() < 0.45 ? pick([2, 4]) : int(1, 5)) : null,
      note: r() < 0.12 ? pick(["Tizza jarohati — og'ir yuk bermaslik", 'Ertalabki vaqtni afzal ko‘radi', 'Musobaqaga tayyorlanmoqda', 'Oilaviy chegirma']) : null,
      createdAt: iso(created, int(9, 20), int(0, 59)),
    });
  }

  /* ── Abonementlar va to'lovlar ── */
  const memberships: MembershipRow[] = [];
  const payments: PaymentRow[] = [];
  const methods: PaymentMethod[] = ['cash', 'cash', 'card', 'card', 'card', 'transfer'];
  const cashierIds = [1, 6];

  const addMembership = (clientId: number, plan: PlanRow, start: ISODate, payStatus: 'paid' | 'pending' | null) => {
    const m: MembershipRow = {
      id: memberships.length + 1,
      clientId,
      planId: plan.id,
      startDate: start,
      endDate: addDays(start, plan.durationDays - 1),
      price: plan.price,
      createdAt: iso(start < today ? start : today, int(9, 19), int(0, 59)),
    };
    memberships.push(m);
    if (payStatus) {
      const paidOn = start <= today ? addDays(start, int(0, 2) > 1 ? 1 : 0) : addDays(today, -int(0, 3));
      const on = paidOn > today ? today : paidOn;
      payments.push({
        id: payments.length + 1,
        clientId,
        membershipId: m.id,
        amount: plan.price,
        method: pick(methods),
        status: payStatus,
        paidOn: on,
        note: null,
        createdById: pick(cashierIds),
        createdAt: iso(on, int(9, 20), int(0, 59)),
      });
    }
    return m;
  };

  for (const c of clients) {
    let start = c.createdAt.slice(0, 10) as ISODate;
    if (start > today) start = today;
    for (;;) {
      const plan = pickPlan();
      const end = addDays(start, plan.durationDays - 1);
      const current = end >= today;
      addMembership(c.id, plan, start, current && c.id !== 1 && r() < 0.08 ? 'pending' : 'paid');
      if (current) {
        // Tugashiga oz qolganlarning bir qismi oldindan yangilagan
        if (end <= addDays(today, 10) && r() < 0.35) addMembership(c.id, pickPlan(), addDays(end, 1), r() < 0.7 ? 'paid' : 'pending');
        break;
      }
      if (r() > 0.88 && c.id !== 1) break; // klubni tark etgan
      start = addDays(end, 1 + (r() < 0.6 ? 0 : int(1, 12)));
      if (start > today) break;
    }
  }
  // Demo mijozda albatta faol abonement bo'lsin
  const demoActive = memberships.some((m) => m.clientId === 1 && m.startDate <= today && m.endDate >= today);
  if (!demoActive) addMembership(1, plans[0]!, addDays(today, -9), 'paid');

  /* ── Mashg'ulotlar ── */
  const classes: ClassRow[] = [];
  const from = addDays(startOfWeek(today), -7 * 9);
  const to = addDays(startOfWeek(today), 7 * 4 - 1);
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const wd = weekdayIndex(d);
    groupDefs.forEach((g, gi) => {
      if (!g.days.includes(wd)) return;
      classes.push({
        id: classes.length + 1,
        title: g.title,
        date: d,
        startTime: g.start,
        endTime: g.end,
        groupId: gi + 1,
        coachId: coachId(g.coach),
        room: g.room,
        capacity: g.room === 'Ring' ? 12 : 20,
      });
    });
    if (wd === 5 && r() < 0.6) {
      classes.push({
        id: classes.length + 1,
        title: 'Ochiq trenirovka',
        date: d,
        startTime: '11:00',
        endTime: '12:30',
        groupId: null,
        coachId: coachId(pick(['murabbiy', 'sardor'])),
        room: '1-zal',
        capacity: 30,
      });
    }
  }

  /* ── Davomat (o'tgan mashg'ulotlar) ── */
  const attendance: AttendanceRow[] = [];
  const reliability = new Map(clients.map((c) => [c.id, c.id === 1 ? 0.9 : 0.55 + r() * 0.4]));
  const coveredOn = (clientId: number, date: ISODate) =>
    memberships.some((m) => m.clientId === clientId && m.startDate <= date && m.endDate >= date);
  for (const cls of classes) {
    if (cls.date >= today || cls.groupId === null) continue;
    // So'nggi haftadagi ba'zi mashg'ulotlar ataylab belgilanmagan — murabbiy paneli uchun
    if (cls.date >= addDays(today, -6) && r() < 0.2) continue;
    for (const c of clients) {
      if (c.groupId !== cls.groupId || c.createdAt.slice(0, 10) > cls.date || !coveredOn(c.id, cls.date)) continue;
      const x = r();
      const rel = reliability.get(c.id)!;
      const status: AttendanceStatus = x < rel ? 'present' : x < rel + 0.07 ? 'late' : 'absent';
      attendance.push({
        id: attendance.length + 1,
        classId: cls.id,
        clientId: c.id,
        status,
        markedById: cls.coachId,
        markedAt: iso(cls.date, Number(cls.endTime.slice(0, 2)), 5),
      });
    }
  }

  /* ── Demo mijoz akkaunti ── */
  users.push({
    id: users.length + 1,
    username: 'mijoz',
    password: 'mijoz123',
    fullName: 'Diyorbek Faxriddinov',
    role: 'client',
    phone: '+998 90 111 22 33',
    clientId: 1,
    isActive: true,
    createdAt: clients[0]!.createdAt,
    lastLoginAt: null,
  });

  /* ── Audit (oxirgi to'lovlardan) ── */
  const audit: AuditRow[] = payments
    .filter((p) => p.paidOn >= addDays(today, -10))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((p, i) => ({
      id: i + 1,
      userId: p.createdById,
      action: 'create' as const,
      entity: 'payment' as const,
      entityId: p.id,
      summary: `${clients.find((c) => c.id === p.clientId)!.fullName} — ${p.amount.toLocaleString('ru-RU')} so'm`,
      at: p.createdAt,
    }));

  return {
    users: users.map((u) => (u.username === 'admin' ? { ...u, lastLoginAt: now } : u)),
    clients,
    groups,
    plans,
    memberships,
    payments,
    classes,
    attendance,
    audit,
  };
}
