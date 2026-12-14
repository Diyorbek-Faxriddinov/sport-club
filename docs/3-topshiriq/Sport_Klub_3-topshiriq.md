# 3-topshiriq: Foydalanuvchi interfeysi, dizayn patternlari va dasturiy ta’minot sifati

**11-variant — «Sport Klub»**

| | |
|---|---|
| Fan | Dasturiy injiniringga kirish |
| Ta’lim yo‘nalishi | Dasturiy injiniring |
| Talaba | Faxriddinov Diyorbek Otabekovich |
| Guruh | 312-24 |
| Variant | 11 — «Sport Klub» |
| O‘qituvchi | Nuritdinov Nurbek |
| Kod (GitHub) | https://github.com/Diyorbek-Faxriddinov/sport-club |

**Loyiha haqida qisqacha.** «Sport Klub» — sport klubi uchun veb-tizim: mijozlar, abonementlar, to‘lovlar, mashg‘ulotlar jadvali, davomat va hisobotlar bitta joyda yuritiladi. Tizimda beshta rol bor: Administrator, Murabbiy, Klub egasi, Buxgalter va Mijoz. Texnologiyalar: React 19 + TypeScript (frontend), Express 5 + MySQL 8 + Drizzle ORM (backend), umumiy `packages/shared` paketi (tiplar, zod sxemalari, ruxsatlar, biznes qoidalari). 1–2-topshiriqlarda talablar, UML modellari va arxitektura tayyorlangan edi. 3-topshiriq shu ishlab turgan kod ustida bajarildi: interfeys baholandi, dizayn patternlari kodga kiritildi va mahsulot sifati o‘lchandi.

**Natijalar bir qarashda**

| Ko‘rsatkich | Natija |
|---|---|
| Wireframe ekranlar | 6 ta (5 ta desktop + 1 ta mobil) |
| Nilsen evristikalari bo‘yicha topilgan kamchiliklar | 7 ta; 6 tasi tuzatildi, 1 tasi ochiq qoldi |
| Kodga kiritilgan patternlar | Factory Method, Facade, Observer + refaktoringda Strategy |
| Test holatlari | 14 ta; 3 ta funksional va 1 ta UI nuqson topildi va tuzatildi |
| Avtomatik testlar | 45 ta, 45 tasi o‘tdi (100%) |
| Test qamrovi (backend + shared) | qatorlar 94,7%, tarmoqlanish 86,3% |
| Kod hajmi | 12 643 LOC, 1 363 ta funksiya, o‘rtacha V(G) = 2 |

---

## I. Foydalanuvchi interfeysini loyihalash

### 1. Wireframe yaratish

#### 1.1. Foydalanuvchilar va asosiy vazifalar

**1-jadval.** Foydalanuvchilar va ular bajaradigan asosiy vazifalar

| № | Foydalanuvchi | Asosiy vazifa | Ishlatiladigan ekranlar |
|---|---|---|---|
| 1 | Administrator | Yangi mijozni ro‘yxatga olish va unga to‘lov bilan abonement sotish | Bosh sahifa → Mijozlar → Mijoz profili → Abonement formasi |
| 2 | Murabbiy | Bugungi mashg‘ulot davomatini belgilash («Keldi», «Kechikdi», «Kelmadi») | Bosh sahifa → Davomat |
| 3 | Klub egasi / Buxgalter | Tanlangan davr tushumini ko‘rish va hisobotni eksport qilish | Hisobotlar, To‘lovlar |
| 4 | Mijoz | Abonement muddati, yaqin mashg‘ulotlar va o‘z davomatini ko‘rish | Mijoz portali (mobil) |

#### 1.2. Wireframe’lar

Wireframe’lar past aniqlikda (lo-fi) chizildi: faqat kulrang bloklar, matn o‘rnida chiziqlar, rasm va grafik o‘rnida X belgili to‘rtburchak. Maqsad — rang va bezakka chalg‘imasdan ekran tuzilishini, navigatsiyani va tugmalar joyini kelishib olish. Har bir ekranda navigatsiya paneli (yon menyu va yuqori panel), kontent bloklari, tugmalar va rasm o‘rinlari ko‘rsatilgan. Vosita: HTML/CSS, Balsamiq uslubidagi qo‘lyozma shrift bilan. Manba fayllar `docs/3-topshiriq/rasmlar/wireframe/` papkasida.

![1-rasm. Wireframe: a) Kirish (login) — desktop](rasmlar/wireframe/1-kirish.png)

![2-rasm. Wireframe: b) Bosh sahifa — KPI kartalari, grafik o‘rinlari, bugungi mashg‘ulotlar va tugayotgan abonementlar](rasmlar/wireframe/2-bosh-sahifa.png)

![3-rasm. Wireframe: c) Mijozlar ro‘yxati (katalog) — qidiruv, holat filtri, jadval va sahifalash](rasmlar/wireframe/3-mijozlar-royxati.png)

![4-rasm. Wireframe: d) Mijoz profili (batafsil sahifa) — banner, amallar, ko‘rsatkichlar, tarix tablari](rasmlar/wireframe/4-mijoz-profili.png)

![5-rasm. Wireframe: e) Abonement rasmiylashtirish formasi (modal oyna)](rasmlar/wireframe/5-abonement-formasi.png)

![6-rasm. Wireframe: f) Mijoz portali — mobil ko‘rinish (390 px)](rasmlar/wireframe/6-mobil-portal.png)

### 2. Prototip yaratish va foydalanish qulayligini baholash

#### 2.1. Rangli maket va interaktiv prototip

Wireframe asosida rangli maket tayyorlandi va u ishlaydigan interaktiv prototipga aylantirildi. Prototip Figma’da emas, to‘g‘ridan-to‘g‘ri React’da qurilgan. Buning sababi shuki, loyiha keyingi topshiriqlarda ham shu kod ustida rivojlanadi: prototipdagi har bir tugma haqiqiy ekranni ochadi, formalar validatsiya qiladi va ma’lumot saqlanadi. Figma’dagi «Prototype» rejimidagi bog‘lanishlar shu yerda haqiqiy navigatsiya bilan bajariladi (8-rasm). Prototipni serversiz ham ochish mumkin: brauzer ichidagi demo rejimda (`npm run dev`) ma’lumotlar `localStorage` da saqlanadi.

**2-jadval.** Maket uslubi

| Element | Tanlov |
|---|---|
| Ranglar (5 ta) | Brend: to‘q sariq → pushti gradient `#ff5b1f → #ff2e63`; asosiy matn `#0d1524`; fon `#f3f5f9` / sirt `#ffffff`; muvaffaqiyat `#10b981`; ogohlantirish va xato `#f59e0b` / `#f43f5e`. Qorong‘i mavzu ham bor |
| Shriftlar | Sarlavhalar — Unbounded; matn — Manrope |
| Ikonkalar | Lucide (bir xil chiziq qalinligi) |
| Komponentlar | Yagona dizayn tizimi: Button, Input, Modal, DataTable, Badge, StatCard (`apps/web/src/components/ui`) |

![7-rasm. Aniqlik (fidelity) darajalari: bitta ekranning lo-fi wireframe’i va hi-fi prototipi](rasmlar/prototip/0-aniqlik-darajalari.png)

![8-rasm. Prototip: ekranlar oqimi — tugma bosilganda keyingi ekran ochiladi](rasmlar/prototip/0-ekranlar-oqimi.png)

![9-rasm. Hi-fi: Bosh sahifa (Administrator)](rasmlar/prototip/2-bosh-sahifa.png)

![10-rasm. Hi-fi: Mijozlar ro‘yxati](rasmlar/prototip/3-mijozlar-royxati.png)

![11-rasm. Hi-fi: Abonement formasi — tarif tanlanganda tugash sanasi va jami summa avtomatik hisoblanadi](rasmlar/prototip/5-abonement-formasi.png)

![12-rasm. Hi-fi: Mijoz portali, mobil ko‘rinish](rasmlar/prototip/6-mobil-portal.png)

#### 2.2. Nilsen evristikalari bo‘yicha tekshiruv

Prototip 10 ta evristika bo‘yicha ekranma-ekran tekshirildi. Har bir kamchilikka Nilsenning og‘irlik shkalasi bo‘yicha baho berildi: 0 — muammo emas, 1 — kosmetik, 2 — kichik, 3 — katta, 4 — halokatli.

**3-jadval.** Nilsen evristikalari bo‘yicha natija

| № | Evristika | Holat | Topilgan holat (ekran) | Og‘irlik | Qaror |
|---|---|---|---|---|---|
| 1 | Tizim holatining ko‘rinishi | ✓ | Yuklanishda skeleton, saqlashda toast xabari, davomatda «N ta o‘zgarish saqlanmagan» paneli bor | — | — |
| 2 | Tizim va real dunyo mosligi | ⚠ | Ilova sanani «2 dek 2026» ko‘rinishida yozadi, lekin brauzerning sana maydoni ingliz tilidagi brauzerda «12/02/2026» ko‘rsatadi | 1 | Ochiq: o‘z sana tanlagichini yozish tavsiya etiladi |
| 3 | Foydalanuvchi nazorati va erkinligi | ✗ | **H3.** Filtrlangan ro‘yxat bo‘sh qolsa, «Filtrlarni o‘zgartirib ko‘ring» degan yozuv chiqadi, lekin bir bosishda tozalash imkoni yo‘q (Mijozlar, To‘lovlar) | 2 | Tuzatildi: «Filtrlarni tozalash» tugmasi |
| 4 | Izchillik va standartlar | ✗ | Eksport tugmasi «Mijozlar»da «Eksport», «To‘lovlar» va «Hisobotlar»da «CSV» deb atalgan; formatlar ham bir xil emas edi | 1 | Tuzatildi: hamma joyda bitta «Eksport ▾» menyusi (3.2-band) |
| 5 | Xatolarning oldini olish | ✗ | **H5.** Zal nomi erkin matn: «1 zal» va «1-zal» ikki xil zal hisoblanib, to‘qnashuv tekshiruvi ishlamay qolardi va bir zal ikki marta band qilinardi. Tug‘ilgan sana kelajakda bo‘lishi mumkin edi | 3 | Tuzatildi: mavjud zallar ro‘yxati va nomni normallashtirish (TC-10), sana tekshiruvi (TC-09) |
| 6 | Eslab qolish o‘rniga tanib olish | ✗ | **H6.** Planshet kengligida davomat tugmalarida faqat ✓ ⏱ ✕ ikonkalari qoladi, ma’nosini eslab qolish kerak | 2 | Tuzatildi: ikonkalar izohi va tooltip |
| 7 | Moslashuvchanlik va samaradorlik | ✓ | `Ctrl+K` tezkor qidiruv, «Hammasi keldi» tugmasi, kirishda bir bosishli demo rollar bor | — | — |
| 8 | Estetik va minimalistik dizayn | ✗ | **H8.** Tor ekranda davomat sanagichlarining yozuvi kesilib qoladi («BELGILANMAGA…») | 1 | Tuzatildi: konteyner tor bo‘lsa 2 ustun |
| 9 | Xatoni tushunish va tuzatishga yordam | ✓ | Xabarlar sababni va yechimni aytadi, masalan: «Bu davrda mijozning boshqa abonementi bor (… — …). Yangisini 2026-12-01 dan boshlang.» | — | — |
| 10 | Yordam va hujjatlar | ✗ | **H10.** Kirish sahifasida parolni unutgan foydalanuvchi nima qilishi yozilmagan | 2 | Tuzatildi: yordam matni. Ochiq: tizim ichida foydalanuvchi qo‘llanmasi yo‘q |

#### 2.3. Kursdoshlar bilan foydalanish qulayligi sinovi

**Sinov protokoli.** Ishtirokchiga «Administrator» sifatida kirib, quyidagi vazifani bajarish topshiriladi: *«Mijoz Shohjahon Tursunovga "3 oylik" abonement rasmiylashtiring va to‘lovni karta orqali qabul qiling.»* Kuzatuvchi yordam bermaydi. Bajarish vaqti, bosishlar soni va qiynalgan joylar yozib boriladi. Oxirida ishtirokchi qulaylikni 1–5 ball bilan baholaydi. Eng qisqa yo‘l kirgandan keyin 5 ta bosish: Mijozlar → mijoz qatori → Abonement → «3 oylik» → Rasmiylashtirish (8-rasm).

**4-jadval.** Sinov natijalari *(jadval 2–3 nafar kursdosh bilan o‘tkazilgan sinovdan keyin to‘ldiriladi)*

| Ishtirokchi | Bajarish vaqti | Bosishlar | Xatolar | Qiynalgan joy | Baho (1–5) |
|---|---|---|---|---|---|
| 1-kursdosh | | | | | |
| 2-kursdosh | | | | | |
| 3-kursdosh | | | | | |

#### 2.4. «Oldin / keyin» taqqoslash

![13-rasm. H3, oldin: filtr natijasi bo‘sh, lekin boshlang‘ich holatga qaytish uchun har bir filtrni qo‘lda bekor qilish kerak](rasmlar/nilsen/h3-filtr-oldin.png)

![14-rasm. H3, keyin: «Filtrlarni tozalash» tugmasi bir bosishda boshlang‘ich holatga qaytaradi](rasmlar/nilsen/h3-filtr-keyin.png)

![15-rasm. H5, oldin: zal nomi erkin matn — «1 zal» yozilsa ham saqlanadi, «1-zal» bilan to‘qnashuv aniqlanmaydi](rasmlar/nilsen/h5-zal-oldin.png)

![16-rasm. H5, keyin: mavjud zallar ro‘yxati taklif qilinadi, imlo farqi esa to‘qnashuvni yashirmaydi (natija — 25-rasm)](rasmlar/nilsen/h5-zal-keyin.png)

![17-rasm. H6 va H8, oldin: tugmalarda faqat ikonka, «BELGILANMAGAN» sanagichi kesilgan](rasmlar/nilsen/h6-davomat-oldin.png)

![18-rasm. H6 va H8, keyin: ikonkalar izohi, sanagichlar ikki ustunda](rasmlar/nilsen/h6-davomat-keyin.png)

![19-rasm. H10, oldin: kirish formasida yordam yo‘q](rasmlar/nilsen/h10-login-oldin.png)

![20-rasm. H10, keyin: parolni unutganda nima qilish kerakligi yozilgan](rasmlar/nilsen/h10-login-keyin.png)

---

## II. Dizayn patternlari

### 3. Patternlardan foydalanib dasturiy yechim yaratish

GoF patternlari uch guruhga bo‘linadi. Loyihada har bir guruhdan bittadan pattern qo‘llandi. Har biri uchun avval kodda haqiqiy muammo topildi, pattern esa shu muammoni yechish uchun tanlandi.

**5-jadval.** Pattern guruhlari va loyihadagi tanlov

| Guruh | Vazifasi | Tanlangan pattern | Loyihadagi joyi | Hal qilgan muammo |
|---|---|---|---|---|
| Yaratuvchi | Obyektlarni yaratish | Factory Method | `apps/web/src/lib/export/exporters.ts` | Uch sahifada faqat CSV bor edi; yangi format qo‘shish har bir sahifani o‘zgartirishni talab qilardi |
| Tuzilmaviy | Sinf va obyektlarni birlashtirish | Facade | `apps/api/src/services/membership-sales.ts` | Abonement sotishning 6 qadami 42 qatorli route ichida aralashib yotgan edi |
| Xulq-atvor | Obyektlarning o‘zaro ta’siri | Observer | `apps/api/src/events/` | Audit har bir amal ichiga qo‘lda yozilgan; SMS/Telegram xabarnomasini (FR-28) qo‘shish uchun joy yo‘q edi |

Loyihada Singleton ham bor. MySQL ulanishlar puli (`db/client.ts` dagi `pool`) modul darajasida bitta nusxa sifatida yaratiladi va butun dastur bo‘ylab ishlatiladi. Lekin u yangi yechim emas, shuning uchun yaratuvchi guruhdan Factory Method tanlandi.

#### 3.1. Factory Method — eksport formatlari

**Muammo.** Mijozlar, To‘lovlar va Hisobotlar sahifalarida eksport bir xil `downloadCSV()` funksiyasini to‘g‘ridan-to‘g‘ri chaqirardi. PDF yoki JSON kerak bo‘lsa, uchala sahifa kodini ham o‘zgartirish kerak edi.

**Yechim.** `Exporter` interfeysi (Product) va uchta aniq eksportchi (ConcreteProduct) yaratildi. Qaysi sinf yaratilishini `ExporterFactory.create(format)` (Creator) hal qiladi. Sahifa faqat format nomini biladi. Menyu ro‘yxati ham fabrikadan olinadi, shuning uchun yangi format menyuda o‘zi paydo bo‘ladi.

![21-rasm. Factory Method: UML sinflar diagrammasi](diagrammalar/01-factory-method.png)

```ts
// apps/web/src/lib/export/exporters.ts (qisqartirilgan)
export interface Exporter {                       // Product
  readonly format: ExportFormat; readonly extension: string; readonly mimeType: string;
  render(data: TableData): string;
}
export class CsvExporter implements Exporter { /* BOM + ";" — Excel uchun */ }
export class JsonExporter implements Exporter { /* [{ ustun: qiymat }] */ }
export class HtmlExporter implements Exporter { /* chop etish → PDF */ }

export class ExporterFactory {                    // Creator
  private static readonly registry = new Map<ExportFormat, () => Exporter>([
    ['csv', () => new CsvExporter()], ['json', () => new JsonExporter()], ['html', () => new HtmlExporter()],
  ]);
  static create(format: ExportFormat): Exporter { /* registry'dan yaratadi, noma'lum formatda xato */ }
  static register(format: ExportFormat, make: () => Exporter) { this.registry.set(format, make); }
}

// apps/web/src/lib/export/download.ts — mijoz kodi
export function exportTable(format: ExportFormat, data: TableData, filename: string) {
  const exporter = ExporterFactory.create(format);   // qaysi sinf — bu yerda noma'lum
  const content = exporter.render(data);
  /* html → chop etish oynasi; boshqalari → fayl yuklab olish */
}
```

**Natija.** «To‘lovlar» sahifasida eksport menyusi (22-rasm) va «Chop etish / PDF» formatining haqiqiy ma’lumotlar bilan chiqishi (23-rasm). Testlar: `apps/web/test/exporters.test.ts`, 5 tadan 5 tasi o‘tdi. Ular har bir format, XSS himoyasi va `register()` orqali yangi format qo‘shishni tekshiradi.

![22-rasm. Factory Method natijasi: formatlar menyusi (ro‘yxat fabrikadan olinadi)](rasmlar/patternlar/factory-menyu.png)

![23-rasm. Factory Method natijasi: HtmlExporter chiqishi — PDF sifatida saqlashga tayyor sahifa](rasmlar/patternlar/factory-html-natija.png)

#### 3.2. Facade — abonement sotish

**Muammo.** `POST /memberships` route’i 42 qator bo‘lib, 6 ta quyi tizimni o‘zi boshqarardi: mijoz va tarifni tekshirish, ustma-ustlikni qulflab tekshirish, abonementni yozish, to‘lovni yozish, auditni yozish, DTO qaytarish.

**Yechim.** `MembershipSalesFacade.sell()` barcha qadamlarni bitta chaqiruv ortiga yashiradi. Route ham, testlar ham quyi tizimlarni bilmaydi.

![24-rasm. Facade: UML diagramma (raqamlar — sell() ichidagi qadamlar tartibi)](diagrammalar/02-facade.png)

**Oldin** (`routes/memberships.ts`, 42 qator, qisqartirilgan):

```ts
membershipsRouter.post('/', allow('memberships.manage'), async (req, res) => {
  const user = me(req);
  const v = validate(membershipInputSchema, req.body);
  const [client] = await db.select().from(clients).where(eq(clients.id, v.clientId));
  if (!client) throw notFound('Mijoz');
  const [plan] = await db.select().from(plans).where(eq(plans.id, v.planId));
  if (!plan) throw notFound('Tarif');
  if (!plan.isActive) throw new HttpError(422, 'Bu tarif sotuvda emas');
  const id = await db.transaction(async (tx) => {
    const [overlap] = await tx.select(/* … */).where(and(eq(…), lte(…), gte(…))).limit(1).for('update');
    if (overlap) throw fieldError(409, `Bu davrda mijozning boshqa abonementi bor …`, 'startDate', '…');
    const [{ id }] = await tx.insert(memberships).values({ /* … */ }).$returningId();
    await audit(user.id, 'create', 'membership', id, `${client.fullName} — ${plan.name}`, tx);
    if (v.recordPayment && v.price > 0) { /* insert payments + audit */ }
    return id;
  });
  const [m] = await loadMemberships({ where: sql`m.id = ${id}` });
  res.status(201).json(m);
});
```

**Keyin** (`routes/memberships.ts`, 3 qator):

```ts
membershipsRouter.post('/', allow('memberships.manage'), async (req, res) => {
  res.status(201).json(await membershipSales.sell(validate(membershipInputSchema, req.body), me(req).id));
});
```

```ts
// apps/api/src/services/membership-sales.ts (qisqartirilgan)
export class MembershipSalesFacade {
  constructor(private readonly database: DB = db, private readonly bus: EventBus = events) {}
  async sell(input: MembershipInput, actorId: number): Promise<Membership> {
    const client = await this.requireClient(input.clientId);          // 1
    const plan = await this.requireSellablePlan(input.planId);        // 1
    const id = await this.database.transaction(async (tx) => {        // 2
      const existing = await tx.select(/* … */).where(eq(memberships.clientId, input.clientId)).for('update');
      const overlap = findOverlap(existing, input);                   // 3 — shared/rules.ts
      if (overlap) throw fieldError(409, overlapMessage(overlap), 'startDate', OVERLAP_FIELD_MESSAGE);
      /* 4: INSERT memberships (+ payments) */
      await this.bus.publish({ type: 'membership.sold', /* … */ }, tx); // 5 — Observer
      return membershipId;
    });
    return (await loadMemberships({ where: sql`m.id = ${id}` }))[0]!;  // 6
  }
}
```

Route’ning siklomatik murakkabligi 4 dan 1 ga tushdi (6.1-band). 409/422 xatolari va tranzaksiya qulfi o‘zgarmadi. Buni ilgari yozilgan «abonement: … ustma-ust» integratsion testi tasdiqlaydi.

#### 3.3. Observer — domen hodisalari

**Muammo.** Audit yozish har bir amal ichiga `audit(...)` chaqiruvi sifatida qo‘lda qo‘yilgan edi. Mijozga abonement rasmiylashtirilgani haqida xabar yuborish (FR-28) uchun xuddi shu amallarni yana o‘zgartirish kerak bo‘lardi.

**Yechim.** `EventBus` (Subject) kuzatuvchilar ro‘yxatini yuritadi. Amal (`MembershipSalesFacade`, `paymentsRouter`) faqat `publish()` qiladi. Kuzatuvchilar (`auditSubscriber`, `NotificationSubscriber`) mustaqil ishlaydi. Xabarnoma kanali ham interfeys orqali almashtiriladi: hozircha konsol, keyinroq SMS yoki Telegram. Bu namuna kodidagi kutubxona misolining «Sport Klub» uchun moslangan ko‘rinishi.

![25-rasm. Observer: UML sinflar diagrammasi](diagrammalar/03-observer.png)

```ts
// apps/api/src/events/bus.ts
export interface EventSubscriber {                        // Observer
  readonly name: string;
  handle(event: DomainEvent, ex: Executor): Promise<void>;
}
export class EventBus {                                   // Subject
  private readonly subscribers = new Set<EventSubscriber>();
  subscribe(s: EventSubscriber): () => void { this.subscribers.add(s); return () => this.subscribers.delete(s); }
  async publish(event: DomainEvent, ex: Executor = db) { for (const s of this.subscribers) await s.handle(event, ex); }
}

// apps/api/src/events/subscribers.ts — ConcreteObserver'lar
export const auditSubscriber: EventSubscriber = { name: 'audit', async handle(event, ex) { /* audit_log */ } };
export class NotificationSubscriber implements EventSubscriber {
  constructor(private readonly channel: NotificationChannel = consoleChannel) {}
  async handle(event: DomainEvent) { /* matn → channel.send(phone, text); kanal xatosi amalni buzmaydi */ }
}

// apps/api/src/events/index.ts
export const events = new EventBus();
events.subscribe(auditSubscriber);
events.subscribe(notifications);
```

Audit kuzatuvchisi hodisa e’lon qilingan tranzaksiya (`ex`) ichida yozadi. Shuning uchun abonement va uning audit yozuvi yo birga saqlanadi, yo birga bekor bo‘ladi, refaktoringdan oldingidek.

**Natija.** Haqiqiy server: abonement sotilganda kuzatuvchi mijozga xabarnoma chiqardi (26-rasm), audit jurnaliga ikkita yozuv tushdi (27-rasm).

![26-rasm. Facade + Observer natijasi: POST /api/memberships va server konsolidagi xabarnoma](rasmlar/patternlar/observer-konsol.png)

![27-rasm. Observer natijasi: audit jurnali — abonement va to‘lov yozuvlari kuzatuvchi tomonidan yozilgan](rasmlar/patternlar/observer-audit.png)

Testlar: `apps/api/test/patterns.test.ts` (Observer — 3 ta: obuna tartibi va obunani bekor qilish, kanal xatosiga chidamlilik, kutilayotgan to‘lovga xabar yuborilmasligi) va `api.test.ts` dagi «Facade + Observer (integratsiya)» testi. Hammasi o‘tdi.

### 4. Vaziyatga mos patternni tanlash

#### 4.1. Vaziyatlar jadvali

**6-jadval.** Vaziyatga mos patternni tanlash

| № | Vaziyat | Mos pattern | Asoslash |
|---|---|---|---|
| 1 | Tizimda ma’lumotlar bazasiga ulanish obyekti faqat bitta bo‘lishi kerak | Singleton | Ulanish qimmat resurs; bitta nusxa butun dastur bo‘ylab ishlatiladi |
| 2 | To‘lov Click, Payme yoki Uzum orqali amalga oshiriladi, usul ish vaqtida tanlanadi | Strategy | Har bir to‘lov tizimi bitta `PaymentStrategy` interfeysini amalga oshiradi; buyurtma kodi qaysi tizim tanlanganini bilmaydi va yangi tizim kodni o‘zgartirmasdan qo‘shiladi |
| 3 | Eski tizim ma’lumotni XML’da qaytaradi, yangi modul esa JSON kutadi | Adapter | Adapter eski interfeysni yangi modul kutgan interfeysga o‘giradi; eski tizimga ham, yangi modulga ham tegilmaydi |
| 4 | Hisobot PDF, DOCX yoki HTML ko‘rinishida yaratiladi, turi sozlamaga bog‘liq | Factory Method | Sozlamadagi tur bo‘yicha fabrika kerakli generatorni yaratadi; mijoz kodi faqat umumiy interfeysni chaqiradi (3.1-banddagi eksport aynan shunday qurilgan) |
| 5 | Buyurtma holati o‘zgarganda mijozga, omborga va kuryerga xabar borishi kerak | Observer | Buyurtma qabul qiluvchilarni bilmaydi va faqat hodisa e’lon qiladi; yangi qabul qiluvchi (masalan, buxgalteriya) faqat obuna bo‘ladi (3.3-band) |
| 6 | Ombor, to‘lov va yetkazib berish quyi tizimlarini bitta oddiy interfeys orqali chaqirish kerak | Facade | Fasad murakkab ketma-ketlikni bitta metod ortiga yashiradi; chaqiruvchi quyi tizimlarga bog‘lanmaydi (3.2-band) |

#### 4.2. Refaktoring: jadval to‘qnashuvlari → Strategy

**Kod hidi.** Mashg‘ulot qo‘shilganda murabbiy, zal va guruh bandligi `if / else if` zanjiri bilan tekshirilardi. Bu zanjir ikki joyda deyarli so‘zma-so‘z takrorlangan edi: API’da (`routes/classes.ts`) va brauzerdagi demo serverda (`mock/server.ts`). Mock’dagi funksiyaning murakkabligi V(G) = 11 bo‘lib, tavsiya etilgan 10 dan oshgan. 2-topshiriqning «qolgan ish» bandida aynan shu takrorlanish qayd etilgan edi. Bundan tashqari, zal nomi to‘liq mos kelishi kerak edi (H5, TC-10).

**Oldin** (`apps/web/src/api/mock/server.ts`; API’da ham xuddi shu mantiq bor edi):

```ts
const classConflicts = (db: MockDB, ix: Ix, input: T.ClassInput, date: string, ignoreId?: number) => {
  const out: string[] = [];
  for (const c of db.classes) {
    if (c.id === ignoreId || c.date !== date || !(c.startTime < input.endTime && c.endTime > input.startTime)) continue;
    const when = `${date} ${c.startTime}–${c.endTime}`;
    if (c.coachId === input.coachId) out.push(`Murabbiy band: «${c.title}» (${when})`);
    else if (input.room && c.room === input.room) out.push(`${c.room} band: «${c.title}» (${when})`);
    else if (input.groupId && c.groupId === input.groupId) out.push(`${ix.groups.get(c.groupId)?.name} guruhida boshqa mashg'ulot: «${c.title}» (${when})`);
  }
  return out;
};
```

**Keyin** (`packages/shared/src/conflicts.ts` — API ham, mock ham shu moduldan foydalanadi):

```ts
export interface ConflictRule {                                   // Strategy
  readonly name: string;
  check(existing: ScheduledClass, next: ClassCandidate): string | null;
}
export const coachRule: ConflictRule = { name: 'coach', check: (e, n) => (e.coachId === n.coachId ? `Murabbiy band: «${e.title}» (${when(e)})` : null) };
export const roomRule: ConflictRule  = { name: 'room',  check: (e, n) => (n.room && normalizeRoom(e.room) === normalizeRoom(n.room) ? `${e.room} band: …` : null) };
export const groupRule: ConflictRule = { name: 'group', check: (e, n) => (n.groupId && e.groupId === n.groupId ? `${e.groupName} guruhida …` : null) };
export const DEFAULT_CONFLICT_RULES = [coachRule, roomRule, groupRule];

export function detectConflicts(existing, next, rules = DEFAULT_CONFLICT_RULES): string[] {   // Context
  const messages: string[] = [];
  for (const e of existing) {
    if (!timesOverlap(e, next)) continue;
    for (const rule of rules) {
      const msg = rule.check(e, next);
      if (msg) { messages.push(msg); break; }
    }
  }
  return messages;
}

// mock/server.ts — endi bitta chaqiruv
const classConflicts = (db, ix, input, date, ignoreId) =>
  detectConflicts(db.classes.filter((c) => c.id !== ignoreId && c.date === date).map(/* + groupName */), input);
```

![28-rasm. Strategy: refaktoringdan keyingi UML diagramma](diagrammalar/04-strategy.png)

**7-jadval.** Refaktoring natijasi

| Ko‘rsatkich | Oldin | Keyin |
|---|---|---|
| Qoida yozilgan joylar | 2 ta (API + mock) | 1 ta (`shared/conflicts.ts`) |
| V(G): mock `classConflicts` | 11 | 1 (+ `detectConflicts` = 5) |
| V(G): API `findConflicts` | 8 | 2 (yagona shart — `ignoreId ?? 0`) |
| Yangi qoida qo‘shish | Ikki faylda `else if` qo‘shish | Bitta `ConflictRule` obyekti; `detectConflicts` o‘zgarmaydi |
| «1 zal» / «1-zal» | Turli zal deb hisoblanadi | Bitta zal (`normalizeRoom`) |

Xatti-harakat saqlandi: har bir to‘qnashgan mashg‘ulot uchun birinchi mos qoida xabari olinadi. Buni «jadval: to‘qnashuv → 409, force» integratsion testi va Strategy uchun yozilgan 4 ta birlik testi tasdiqlaydi. Testlardan biri yangi qoida qo‘shilganda `detectConflicts` o‘zgarmasligini ham tekshiradi.

![29-rasm. Strategy natijasi: «1 zal» deb yozilgan mashg‘ulot uchun «1-zal band» to‘qnashuvi aniqlandi](rasmlar/patternlar/strategy-natija.png)

---

## III. Dasturiy ta’minot sifati

### 5. Sifat atributlarini aniqlash va SQA jarayoni

#### 5.1. Muhim sifat atributlari (ISO/IEC 25010)

ISO/IEC 25010 modelidagi 8 ta xarakteristikadan (funksional moslik, samaradorlik, moslashuvchanlik, foydalanish qulayligi, ishonchlilik, xavfsizlik, qo‘llab-quvvatlanuvchanlik, ko‘chiriluvchanlik) «Sport Klub» uchun eng muhim 4 tasi tanlandi.

**8-jadval.** Sifat atributlari va o‘lchanadigan talablar

| Atribut | Nega muhim | O‘lchanadigan talab | O‘lchash usuli | Natija |
|---|---|---|---|---|
| Xavfsizlik (maxfiylik, autentiklik) | Tizimda mijozlarning shaxsiy va moliyaviy ma’lumotlari bor; 5 ta rol turli huquqqa ega | Rolga ruxsat berilmagan so‘rovlarning 100% i 403 bilan rad etiladi; 5 marta xato paroldan keyin hisob 15 daqiqaga bloklanadi; parollar faqat bcrypt xeshi sifatida saqlanadi | Rol × endpoint integratsion testlari; bloklash testi | 4 ta rol testi + bloklash testi o‘tdi (100%) |
| Funksional moslik (to‘g‘rilik) | Abonement va jadval qoidalaridagi xato pulga yoki zal ikki marta band bo‘lishiga olib keladi | Avtomatik testlarning ≥ 95% i o‘tadi; ma’lum biznes-qoida nuqsonlari soni chiqarishda 0 ta | `npm test`; 3-jadvaldagi test holatlari | 45 / 45 (100%); topilgan 3 ta nuqson tuzatildi |
| Foydalanish qulayligi | Administrator kun bo‘yi tez ishlashi kerak; murabbiylar telefonda ishlaydi | Yangi administrator «abonement sotish» vazifasini ≤ 90 soniyada va kirgandan keyin ≤ 6 bosishda bajaradi; Nilsen tekshiruvida og‘irligi ≥ 3 bo‘lgan muammo qolmaydi | Kursdoshlar bilan sinov (4-jadval); evristik tekshiruv (3-jadval) | Eng qisqa yo‘l — 5 bosish; og‘irligi 3 bo‘lgan yagona muammo (H5) tuzatildi; vaqt sinovdan keyin yoziladi |
| Samaradorlik (vaqt) | Kassada mijoz kutib turadi — qidiruv tez bo‘lishi kerak | 20 ta bir vaqtdagi foydalanuvchida mijoz qidiruvi so‘rovlarining 95% i 2 soniyadan kam vaqtda javob qaytaradi | 200 ta so‘rov, 20 ta parallel ulanish, 95-persentil (`perf.mjs`) | p50 = 60 ms, **p95 = 88 ms**, p99 = 104 ms (323 so‘rov/s) |

#### 5.2. Sifatni ta’minlash (QA) va sifat nazorati (QC)

| | QA — nuqsonning oldini olish | QC — nuqsonni topish |
|---|---|---|
| Qachon | Kod yozilishidan oldin va yozilayotganda | Kod yozilgandan keyin |
| Kim uchun | Jarayonga qaratilgan | Mahsulotga qaratilgan |
| Loyihadan misol | Validatsiya qoidalari `packages/shared` da bir marta yoziladi va forma ham, API ham shu qoidadan foydalanadi. Tug‘ilgan sana qoidasi (TC-09) bitta joyda tuzatildi va ikkala tomonda bir vaqtda kuchga kirdi. TypeScript `strict` rejimi; biznes qoidalarining bitta modulda bo‘lishi (`rules.ts`, `conflicts.ts`) demo va haqiqiy API’ning farqlanib qolishining oldini oladi | 45 ta avtomatik test, ulardan 3 tasi aynan shu topshiriqda nuqson topdi (TC-09…TC-11); brauzerda skrinshot bilan qo‘lda tekshiruv; test qamrovini o‘lchash; Nilsen bo‘yicha tekshiruv UI kamchiliklarini topdi |

#### 5.3. Test holatlari va SQA sikli

SQA sikli quyidagicha qo‘llandi: test holati yozildi → bajarildi → nuqson qayd etildi → kod tuzatildi → test qayta bajarildi. TC-09…TC-11 avval avtomatik test sifatida yozildi va tuzatishdan **oldin** ishga tushirildi: uchalasi ham yiqildi (30-rasm). Kod tuzatilgandan keyin hammasi o‘tdi (31-rasm).

**9-jadval.** Test holatlari (*Holat* ustunida tuzatishdan oldingi natija ko‘rsatilgan)

| ID | Test holati | Kirish ma’lumoti | Kutilgan natija | Haqiqiy natija | Holat |
|---|---|---|---|---|---|
| TC-01 | Mijozni ism bo‘yicha qidirish | «diyor» | Diyorbek Faxriddinov ro‘yxatda chiqadi | Chiqdi | O‘tdi |
| TC-02 | Telefonning bir qismi bo‘yicha qidirish | «111 22» | Telefon raqami mos mijoz chiqadi | Chiqdi | O‘tdi |
| TC-03 | Noto‘g‘ri ma’lumot bilan mijoz qo‘shish | ism «Te», tel. «123» | 422, «Kamida 3 belgi» | 422 | O‘tdi |
| TC-04 | Band telefon bilan mijoz qo‘shish | +998 90 111 22 33 | 409, «Bu telefon raqamli mijoz allaqachon mavjud» | 409 | O‘tdi |
| TC-05 | Ustma-ust abonement sotish | Mavjud davr ichidagi sana | 409 va yangi boshlanish sanasi taklifi | 409, «… dan boshlang» | O‘tdi |
| TC-06 | Tugash sanasi boshlanishdan oldin | tugash = boshlanish − 1 kun | 422 | 422 | O‘tdi |
| TC-07 | Band murabbiyga mashg‘ulot qo‘yish | Shu vaqt, shu murabbiy | 409, «Murabbiy band: …» | 409 | O‘tdi |
| TC-08 | Kelajakdagi mashg‘ulotga davomat | 2 kundan keyingi mashg‘ulot | 422 | 422 | O‘tdi |
| TC-09 | Kelajakdagi tug‘ilgan sana | bugun + 30 kun | 422, «Tug‘ilgan sana noto‘g‘ri» | **201 — saqlandi** | **O‘tmadi (nuqson D-1)** → tuzatildi → O‘tdi |
| TC-10 | Zal nomini boshqacha yozish | «1 zal» (band «1-zal» vaqtida) | 409, «1-zal band» | **201 — zal ikki marta band** | **O‘tmadi (nuqson D-2)** → tuzatildi → O‘tdi |
| TC-11 | Kelajakda mashg‘uloti bor murabbiyni o‘chirib qo‘yish | sardor, `isActive: false` | 409 | **200 — o‘chirildi, mashg‘ulotlar murabbiysiz qoldi** | **O‘tmadi (nuqson D-3)** → tuzatildi → O‘tdi |
| TC-12 | 5 marta noto‘g‘ri parol | sardor / «x» × 5 | 6-urinishda 429 | 429 | O‘tdi |
| TC-13 | Murabbiy boshqa murabbiy mashg‘ulotini ochishi | murabbiy → boshqa murabbiyning mashg‘uloti | 403 | 403 | O‘tdi |
| TC-14 | Bo‘sh filtr natijasidan chiqish (UI, qo‘lda) | qidiruv «zzzz» + holat filtri | Filtrlarni bir bosishda tozalash imkoni | **Tugma yo‘q** | **O‘tmadi (U-1)** → tuzatildi → O‘tdi |

**Topilgan nuqsonlar va tuzatishlar**

| ID | Nuqson | Sabab | Tuzatish (fayl) |
|---|---|---|---|
| D-1 | Kelajakdagi tug‘ilgan sana qabul qilinardi | Sxemada faqat format tekshirilgan | `packages/shared/src/schemas.ts`: `1900-01-01 ≤ sana ≤ bugun` |
| D-2 | «1 zal» va «1-zal» to‘qnashuv bermasdi | Zal nomlari aniq moslik bilan solishtirilgan | `packages/shared/src/conflicts.ts`: `normalizeRoom()`; UI’da zallar ro‘yxati |
| D-3 | Kelajakda mashg‘uloti bor murabbiyni o‘chirib qo‘yish mumkin edi | Tekshiruv faqat rol o‘zgarishiga qaragan, `isActive` ga emas | `apps/api/src/routes/users.ts` va mock server |
| U-1 | Bo‘sh filtr natijasida qaytish tugmasi yo‘q | Bo‘sh holat dizaynida e’tibordan chetda qolgan | `ClientsPage.tsx`, `PaymentsPage.tsx` |

![30-rasm. SQA sikli, 1-bosqich: test holatlari tuzatishdan oldin — 29 tadan 3 tasi yiqildi (chiqish qisqartirilgan)](rasmlar/sifat/qc-oldin.png)

![31-rasm. SQA sikli, 3-bosqich: tuzatishdan keyin — web 5 / 5, API 40 / 40](rasmlar/sifat/qc-keyin.png)

### 6. Sifat metrikalari asosida mahsulotni baholash

#### 6.1. Metrikalar

Metrikalar loyihaga qo‘shilgan `scripts/metrics.mjs` skripti bilan hisoblandi (`node scripts/metrics.mjs`). U TypeScript kompilyatorining sintaksis daraxtidan foydalanadi:
- **LOC** — kamida bitta izoh bo‘lmagan tokeni bor qatorlar soni.
- **V(G)** — har bir funksiya uchun qaror nuqtalari + 1. Qaror nuqtalari: `if`, `?:`, `for` / `for-in` / `for-of`, `while`, `do`, `case`, `catch`, `&&`, `||`, `??`. Ichki funksiyalar alohida hisoblanadi.

Test qamrovi Node.js’ning o‘z vositasi bilan o‘lchandi (`node --test --experimental-test-coverage`).

**10-jadval.** Sifat metrikalari

| Metrika | Formula / hisoblash | Tavsiya etilgan qiymat | Mening natijam |
|---|---|---|---|
| Kod hajmi (LOC) | Izoh va bo‘sh qatorlarsiz kod qatorlari soni | Taqqoslash uchun asos | **12 643** — backend 2 273, frontend 9 120, shared 1 250 (114 fayl, 1 363 funksiya) |
| Siklomatik murakkablik V(G) | V(G) = E − N + 2 yoki shartlar soni + 1 | ≤ 10 (har bir funksiya) | O‘rtacha **2,0**, mediana 1, maksimum 38; **1 341 ta funksiyada (98,4%) ≤ 10**, 22 tasida > 10 |
| Nuqsonlar zichligi | Nuqsonlar soni / KLOC | Qancha kam — shuncha yaxshi | Funksional nuqsonlar (D-1…D-3): 3 / 12,643 = **0,24 nuqson/KLOC**. Foydalanish qulayligi kamchiliklari alohida hisoblangan: 7 ta (3-jadval) |
| Test qamrovi (coverage) | Testda bajarilgan qatorlar / jami qatorlar × 100% | ≥ 70% | Backend + shared: **94,7%** qator, 86,3% tarmoq, 89,9% funksiya. UI: avtomatik test faqat eksport moduli uchun (qolgani — qo‘lda va skrinshot bilan) |
| Testlardan o‘tish ulushi | O‘tgan testlar / jami testlar × 100% | ≥ 95% | Tuzatishdan oldin 26 / 29 = 89,7%; keyin **45 / 45 = 100%** |

![32-rasm. Test qamrovi hisoboti (API va shared paketi)](rasmlar/sifat/coverage.png)

![33-rasm. LOC va siklomatik murakkablik: scripts/metrics.mjs natijasi](rasmlar/sifat/metrikalar.png)

#### 6.2. Boshqaruv oqimi grafi va V(G) hisobi

Hisoblash uchun 4.2-banddagi refaktoringda yozilgan `detectConflicts()` funksiyasi tanlandi.

![34-rasm. detectConflicts() boshqaruv oqimi grafi](diagrammalar/05-cfg-detectConflicts.png)

- **Tugunlar (N = 7):** 1 — boshlanish; 2 — tashqi sikl sharti; 3 — vaqt kesishmasligi sharti; 4 — ichki sikl sharti; 5 — qoida xabari sharti; 6 — xabarni qo‘shish va `break`; 7 — `return`.
- **Qirralar (E = 10):** e1–e10 (grafda belgilangan).
- **Formula bo‘yicha:** V(G) = E − N + 2 = 10 − 7 + 2 = **5**.
- **Shartlar bo‘yicha tekshiruv:** qaror tugunlari 4 ta (2, 3, 4, 5), V(G) = 4 + 1 = **5**. `scripts/metrics.mjs` ham shu funksiya uchun 5 ni chiqardi.
- **5 ta mustaqil yo‘l** — funksiyani to‘liq sinash uchun kerak bo‘lgan minimal testlar soni:
  1. 1-2-7 — bo‘sh ro‘yxat;
  2. 1-2-3-2-7 — vaqt kesishmaydi;
  3. 1-2-3-4-2-7 — kesishadi, lekin qoidalar ro‘yxati bo‘sh;
  4. 1-2-3-4-5-4-2-7 — kesishadi, lekin hech qaysi qoida mos emas;
  5. 1-2-3-4-5-6-2-7 — to‘qnashuv topildi.

  Har bir yo‘l `apps/api/test/patterns.test.ts` dagi Strategy testlarida alohida tekshiriladi.

#### 6.3. Taqqoslash va xulosa

- **Murakkablik.** Funksiyalarning 98,4% i tavsiya etilgan V(G) ≤ 10 chegarasida, o‘rtacha qiymat 2. Chegaradan oshgan 22 ta funksiya quyidagicha taqsimlanadi:
  - **13 tasi React komponentlari**, masalan `ClientDetailPage` (32), `AttendancePage` (24), `AdminDashboard` (21). Ularda murakkablik shartli render qilishdan kelib chiqadi (`{shart && <Blok/>}`).
  - **5 tasi** mock serverdagi so‘rov ishlovchilari.
  - **2 tasi backend route’lari:** login (11) va foydalanuvchini tahrirlash (11). Ikkinchisining murakkabligiga shu topshiriqdagi D-3 tuzatishi qo‘shgan shart ham hissa qo‘shdi.
  - **1 tasi** HTTP klientning `request()` funksiyasi (11).
  - **1 tasi** demo ma’lumot generatori (`createDemoData`, 38). U faqat test va namoyish uchun ishlatiladi.

  Refaktoring mock’dagi `classConflicts` ni (11) bu ro‘yxatdan chiqardi. **Tavsiya:** katta sahifa komponentlarini qism-komponentlarga ajratish (masalan, `ClientDetailPage` → `ProfileHeader`, `MembershipCard`, `HistoryTabs`). Ikki backend route’dagi tekshiruvlarni esa alohida funksiyalarga chiqarish (masalan, `assertCanDeactivate()`).
- **Test qamrovi va o‘tish ulushi** tavsiya etilgan qiymatlardan yuqori: 94,7% (≥ 70%) va 100% (≥ 95%). Qamrov sirtqi ko‘rinishda yuqori bo‘lsa-da, tarmoqlanish qamrovi `memberships.ts` (45%) va `config.ts` (20%) da past: bu yerda o‘chirish va ishlab chiqarish sozlamalari tarmoqlari testlanmagan. Bu keyingi qadam uchun aniq ro‘yxat.
- **Nuqsonlar zichligi** past (0,24 / KLOC), lekin bu ko‘rsatkich topilgan nuqsonlarni sanaydi, mavjudlarini emas. Testlar 3 ta yangi nuqsonni aynan shu topshiriq davomida topgani shuni ko‘rsatadi: test holatlarini kengaytirish o‘zini oqlaydi.
- **Ochiq kamchiliklar.**
  - UI komponentlarida avtomatik test yo‘q.
  - Sana maydoni brauzer tiliga bog‘liq (H2).
  - Xabarnoma kuzatuvchisi xabarni tranzaksiya tasdiqlanishidan oldin yuboradi. Hozircha bu konsol kanali uchun xavfsiz, lekin haqiqiy SMS kanali ulanganda «outbox» usuli bilan, ya’ni commit’dan keyin yuborilishi kerak.

**Umumiy xulosa:** mahsulot sifati tanlangan 4 ta atribut bo‘yicha qo‘yilgan talablarga javob beradi. Bunga bitta istisno bor: foydalanish qulayligining vaqt ko‘rsatkichi kursdoshlar bilan sinovdan keyin tasdiqlanadi. Kodni qo‘llab-quvvatlash nuqtai nazaridan asosiy xavf — katta UI komponentlari va ikki murakkab backend route’i.

---

## Nazorat savollariga javoblar

1. **Wireframe va prototipning farqi.** Wireframe — past aniqlikdagi statik sxema: ekranda nima qayerda turishini ko‘rsatadi, rang va o‘zaro ta’sir yo‘q (1–6-rasmlar). Prototip — interaktiv model: tugma bosilganda keyingi ekran ochiladi, rang va tipografika qo‘llangan (7–8-rasmlar). Wireframe tuzilmani kelishish uchun, prototip esa foydalanuvchi bilan sinash uchun kerak.
2. **Nilsen evristikalaridan 3 tasi.**
   - *Xatolarning oldini olish:* zal nomini ro‘yxatdan tanlash «1 zal» va «1-zal» chalkashligining oldini oladi.
   - *Foydalanuvchi nazorati:* «Filtrlarni tozalash» tugmasi boshlang‘ich holatga bir bosishda qaytaradi.
   - *Yordam:* kirish sahifasida parolni unutganda nima qilish kerakligi yozilgan.
3. **Pattern guruhlari.**
   - *Yaratuvchi:* obyekt yaratishni yashiradi — Factory Method, Singleton.
   - *Tuzilmaviy:* sinflarni katta tuzilmaga birlashtiradi — Facade, Adapter.
   - *Xulq-atvor:* obyektlar o‘rtasidagi aloqa va mas’uliyat taqsimoti — Observer, Strategy (5-jadval).
4. **Observer hal qiladigan muammo.** Bir obyekt holati o‘zgarganda ko‘plab boshqa obyektlarni xabardor qilish kerak, lekin ularning ro‘yxatini va turini bilmaslik kerak. Loyihada abonement sotish auditni ham, SMS’ni ham bilmaydi; yangi kanal yangi kuzatuvchi sifatida qo‘shiladi (3.3-band).
5. **ISO/IEC 25010 xarakteristikalari:** funksional moslik, samaradorlik, moslashuvchanlik, foydalanish qulayligi, ishonchlilik, xavfsizlik, qo‘llab-quvvatlanuvchanlik, ko‘chiriluvchanlik. **QA va QC farqi:** QA jarayonni yaxshilab nuqsonning oldini oladi (umumiy sxemalar, strict tiplar), QC tayyor mahsulotdan nuqsonni topadi (testlar, tekshiruv) (5.2-band).
6. **Siklomatik murakkablik.** V(G) = E − N + 2 yoki qaror nuqtalari + 1. U funksiyadagi mustaqil yo‘llar sonini, ya’ni to‘liq sinash uchun zarur minimal testlar sonini bildiradi. 10 dan katta qiymat funksiyani tushunish va sinash qiyinligini ko‘rsatadi (6.2-band: `detectConflicts` uchun 5).

## Xulosa

3-topshiriqda «Sport Klub» tizimining interfeysi, kod tuzilishi va sifati ishlab turgan mahsulot ustida ko‘rib chiqildi. 4 ta foydalanuvchi vazifasi uchun 6 ta wireframe chizildi va ular interaktiv React prototipiga aylantirildi. Nilsen evristikalari bo‘yicha 7 ta kamchilik topilib, 6 tasi tuzatildi; ularning to‘rttasi «oldin / keyin» skrinshotlari bilan ko‘rsatilgan. Kodga uch guruhdan uchta pattern kiritildi:
- Factory Method eksport formatlarini kengaytiriladigan qildi;
- Facade 42 qatorli route’ni 3 qatorga qisqartirdi;
- Observer audit va xabarnomani biznes amalidan ajratdi.

Strategy bilan qilingan refaktoring ikki joyda takrorlangan qoidalarni bitta modulga yig‘di va murakkablikni 11 dan 5 ga tushirdi. Sifat bo‘limida 4 ta atribut o‘lchanadigan talab sifatida yozildi va o‘lchandi. 14 ta test holatidan 4 tasi nuqson topdi, ular SQA sikli bo‘yicha tuzatildi. Natijada 45 ta testning hammasi o‘tadi va backend kodining 94,7% i testlar bilan qamrab olingan. Metrikalar asosiy xavfni ham ko‘rsatdi: bu katta UI komponentlari va ikki murakkab backend route’i. Ularni keyingi bosqichda bo‘lish rejalashtirildi.

## Adabiyotlar

1. Gamma E., Helm R., Johnson R., Vlissides J. *Design Patterns: Elements of Reusable Object-Oriented Software.* Addison-Wesley, 1994.
2. Nielsen J. *10 Usability Heuristics for User Interface Design.* Nielsen Norman Group, 1994 (yangilangan 2020).
3. ISO/IEC 25010:2023. *Systems and software engineering — SQuaRE — Product quality model.*
4. McCabe T. J. *A Complexity Measure.* IEEE Transactions on Software Engineering, SE-2(4), 1976.
5. Sommerville I. *Software Engineering.* 10th ed. Pearson, 2016.
6. Pressman R. S., Maxim B. R. *Software Engineering: A Practitioner’s Approach.* 9th ed. McGraw-Hill, 2019.
7. Fowler M. *Refactoring: Improving the Design of Existing Code.* 2nd ed. Addison-Wesley, 2018.
8. Krug S. *Don’t Make Me Think, Revisited.* New Riders, 2014.

## Ilova: kod va natijalarni qayta tekshirish

| Nima | Qayerda |
|---|---|
| Factory Method | `apps/web/src/lib/export/exporters.ts`, `download.ts`, `components/shared/ExportMenu.tsx` |
| Facade | `apps/api/src/services/membership-sales.ts`, `routes/memberships.ts` |
| Observer | `apps/api/src/events/bus.ts`, `subscribers.ts`, `index.ts` |
| Strategy (refaktoring) | `packages/shared/src/conflicts.ts` |
| Abonement qoidalari (2-topshiriqdan qo‘llandi) | `packages/shared/src/rules.ts` |
| Testlar | `apps/api/test/patterns.test.ts`, `apps/api/test/api.test.ts`, `apps/web/test/exporters.test.ts` |
| Metrikalar skripti | `scripts/metrics.mjs` → `docs/3-topshiriq/metrikalar/metrics.json` |

```bash
npm install
npm test                          # web 5 + API 40 (MySQL kerak: apps/api/.env)
npm run test:unit -w @sportklub/api   # MySQL'siz: patternlar va qoidalar
node scripts/metrics.mjs          # LOC va V(G)
```
