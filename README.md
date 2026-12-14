# Sport Klub

Sport klubi uchun boshqaruv tizimi: mijozlar, abonementlar, mashg'ulotlar jadvali, davomat, to'lovlar, hisobotlar va rollar bo'yicha kirish.

> **Holat:** frontend va backend tayyor. Frontend ikki rejimda ishlaydi: brauzer ichidagi **demo API** (mock, hech narsa o'rnatish shart emas) yoki haqiqiy **backend** (Express + MySQL).

Versiyalar tarixi — [CHANGELOG.md](CHANGELOG.md).

## Tuzilma

```
sport-klub/
├── apps/
│   ├── web/                  # Frontend — React 19 + Vite + Tailwind v4
│   │   └── src/
│   │       ├── api/          # API qatlami
│   │       │   ├── contract.ts   # Frontend ↔ backend shartnomasi (interfeys)
│   │       │   ├── http.ts       # Haqiqiy backend uchun REST klient
│   │       │   ├── mock/         # Brauzer ichidagi demo server (seed, db, server)
│   │       │   └── hooks.ts      # TanStack Query hook'lari
│   │       ├── components/
│   │       │   ├── ui/           # Dizayn tizimi: Button, Modal, DataTable, …
│   │       │   ├── layout/       # AppShell, Sidebar, Ctrl+K palitra, guard'lar
│   │       │   └── shared/       # StatCard, ClientPicker, StatusBadge, …
│   │       ├── features/     # Sahifalar (har bo'lim o'z papkasida)
│   │       ├── hooks/ lib/ store/
│   │       └── index.css     # Dizayn tokenlari, mavzular, animatsiyalar
│   └── api/                  # Backend — Express 5 + MySQL 8 + Drizzle ORM
│       ├── drizzle/          # SQL migratsiyalar (drizzle-kit generate)
│       ├── src/
│       │   ├── db/           # schema.ts, client.ts, migrate.ts, seed.ts
│       │   ├── lib/          # auth (JWT), xatolar, audit, formatlash
│       │   ├── services/     # read.ts — SQL → DTO (hosila maydonlar shu yerda)
│       │   ├── routes/       # Har bir bo'lim uchun router (docs/API.md bo'yicha)
│       │   ├── app.ts        # Express ilovasi
│       │   └── index.ts      # Server
│       └── test/api.test.ts  # Integratsion testlar (haqiqiy MySQL)
├── packages/
│   └── shared/               # Frontend VA backend uchun umumiy kod
│       └── src/
│           ├── types.ts      # DTO tiplari
│           ├── schemas.ts    # zod validatsiya sxemalari
│           ├── roles.ts      # Rollar va ruxsatlar matritsasi
│           ├── labels.ts     # O'zbekcha nomlar
│           ├── dates.ts      # Mahalliy sana yordamchilari
│           └── demo/         # Demo ma'lumotlar generatori (mock va DB seed uchun bitta)
└── docs/
    ├── API.md                # REST endpointlar ro'yxati (backend uchun spetsifikatsiya)
    └── prototype/            # Dastlabki g'oya (eski server.js, schema.sql, index.html)
```

**Asosiy g'oya:** tiplar, validatsiya va ruxsatlar `packages/shared` da bir marta yoziladi. Frontend formalari va backend endpointlari bir xil sxemalardan foydalanadi, shuning uchun ular bir-biridan farq qilib qolmaydi.

## Ishga tushirish

Talab: Node.js 22+. Backend uchun qo'shimcha ravishda MySQL 8 kerak.

### 1. Faqat frontend (demo rejim)

```bash
npm install
npm run dev              # http://localhost:5173 — mock API bilan
```

### 2. To'liq tizim (frontend + backend + MySQL)

```bash
npm install
cp apps/api/.env.example apps/api/.env   # DB_PASSWORD va JWT_SECRET ni to'ldiring
npm run db:setup         # baza + jadvallar (migratsiya) + demo ma'lumotlar
npm run dev:full         # API :4000 va frontend :5173 (http rejimida) birga
```

`dev:full` ga port berish mumkin: `npm run dev:full -- --port 5199`.

### Buyruqlar

| Buyruq | Vazifasi |
|---|---|
| `npm run dev` | Frontend (mock API) |
| `npm run dev:api` | Faqat backend, `tsx watch` |
| `npm run dev:full` | Backend + frontend (`VITE_API_MODE=http`) |
| `npm run db:setup` | Migratsiyalarni qo'llash + demo ma'lumotlar |
| `npm run db:seed` | Bazani **tozalab** demo ma'lumotlarni qayta yozish |
| `npm test` | Barcha testlar: web (eksport) + backend birlik va integratsion testlari (alohida `<DB_NAME>_test` bazada) |
| `npm run test:unit -w @sportklub/api` | MySQL'siz birlik testlari: dizayn patternlari va biznes qoidalari |
| `node scripts/metrics.mjs` | Sifat metrikalari: LOC va siklomatik murakkablik |
| `npm run build` | Frontend: tip tekshiruvi + production build |
| `npm run typecheck` | Barcha paketlar |

Sxema o'zgarsa: `apps/api/src/db/schema.ts` ni tahrirlang → `npm run db:generate -w @sportklub/api` → `npm run db:setup`.

## Demo akkauntlar

Kirish sahifasida rol tugmasini bossangiz, shu rol bilan darhol kirasiz.

| Rol | Login | Parol | Ko'radigan bo'limlar |
|---|---|---|---|
| Administrator | `admin` | `admin123` | Hammasi |
| Murabbiy | `murabbiy` | `murabbiy123` | Bosh sahifa, o'z jadvali, davomat |
| Klub egasi | `egasi` | `egasi123` | Mijozlar, to'lovlar, hisobotlar, audit (faqat ko'rish) |
| Buxgalter | `buxgalter` | `buxgalter123` | Mijozlar (ko'rish), to'lovlar, hisobotlar |
| Mijoz | `mijoz` | `mijoz123` | Shaxsiy kabinet, o'z guruhi jadvali |

Qo'shimcha murabbiylar: `dilnoza` va `sardor` (parol `murabbiy123`).

Demo ma'lumotlar (58 mijoz, ~1 yillik to'lovlar va davomat) ikkala rejimda bir xil — `packages/shared/src/demo` dagi generatordan olinadi. Mock rejimida ular brauzerning `localStorage` ida saqlanadi (**Sozlamalar → Demo ma'lumotlarni tiklash**), backend rejimida esa `npm run db:seed` bilan MySQL'ga yoziladi.

## API rejimlari

`apps/web/.env` (namuna: `.env.example`):

| O'zgaruvchi | Qiymat | Ma'nosi |
|---|---|---|
| `VITE_API_MODE` | `mock` (standart) | Brauzer ichidagi demo server |
| | `http` | Haqiqiy backend: `VITE_API_URL` ga so'rov yuboriladi |
| `VITE_API_URL` | `/api` | Dev serverda `/api` → `http://localhost:4000` ga proksi qilinadi |

Mock server va backend bir xil ishlaydi: ruxsatlarni tekshiradi, zod bilan validatsiya qiladi, 401/403/404/409/422/429 xatolarini qaytaradi va audit yozadi. Shu sababli rejimni almashtirganda UI kodini o'zgartirish shart emas.

## Backend

- **Stek:** Express 5, MySQL 8, Drizzle ORM, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`.
- **Xavfsizlik:** parollar bcrypt bilan saqlanadi; parol siyosati — 8–72 bayt, kamida bitta harf va bitta raqam (72 baytdan uzun parol bcrypt'da kesilib qolardi). Bitta IP'dan 15 daqiqada 30 ta muvaffaqiyatsiz kirishdan so'ng 429 qaytadi (`LOGIN_IP_MAX_FAILURES`). CSV eksportda `= + - @` bilan boshlanuvchi katakchalar formula sifatida ishlamaydi. Har so'rovda token tekshiriladi va foydalanuvchi bazadan qayta o'qiladi, shuning uchun o'chirilgan akkaunt darhol kirolmay qoladi. Login bloklash bazada saqlanadi (server qayta ishga tushsa ham amal qiladi). Mavjud bo'lmagan login uchun ham bcrypt ishlaydi, shuning uchun javob vaqtidan login borligini bilib bo'lmaydi. Barcha SQL so'rovlar parametrli. Zaiflik haqida xabar berish tartibi — [SECURITY.md](SECURITY.md).
- **Yaxlitlik:** tashqi kalitlar (FK), CHECK cheklovlari (tugash ≥ boshlanish, summa > 0), noyob indekslar (telefon, login, davomat), abonement va davomat tranzaksiyada yoziladi.
- **Vaqt:** vaqt belgilari UTC'da, sanalar klubning mahalliy kalendar sanasi sifatida saqlanadi.
- **Testlar:** `apps/api/test/api.test.ts` frontendning o'z HTTP klienti orqali haqiqiy serverga murojaat qiladi. Shuning uchun u kontrakt testi vazifasini ham bajaradi.

## Imkoniyatlar

- **Bosh sahifa** — KPI'lar, tushum dinamikasi, mijozlar holati, bugungi mashg'ulotlar, tugayotgan abonementlar (bir bosishda uzaytirish). Murabbiy uchun alohida panel: belgilanmagan davomatlar haqida ogohlantirish chiqadi.
- **Mijozlar** — qidiruv (ism yoki telefon), holat va guruh filtrlari, filtrlar URL'da saqlanadi, CSV eksport, mijozning to'liq profili (abonement, to'lov va davomat tarixi).
- **Abonementlar** — tarif kartochkasidan tanlash, tugash sanasi avtomatik hisoblanadi, ustma-ust tushgan abonementni tizim rad etadi, to'lovni shu joyning o'zida qabul qilish mumkin.
- **Jadval** — haftalik kalendar (ustma-ust mashg'ulotlar yonma-yon chiqadi, "hozir" chizig'i bor) va ro'yxat ko'rinishi. Kalendardagi bo'sh joyni bossangiz, mashg'ulot qo'shish oynasi ochiladi. Mashg'ulotni haftalab takrorlash mumkin. Murabbiy, zal yoki guruh band bo'lsa, tizim to'qnashuv haqida ogohlantirib, tasdiq so'raydi.
- **Davomat** — bir bosishda Keldi / Kechikdi / Kelmadi, "Hammasi keldi" tugmasi, saqlanmagan o'zgarishlar paneli. Qo'yilgan belgini olib tashlash ham mumkin. Kelajakdagi mashg'ulot uchun davomat qilib bo'lmaydi.
- **To'lovlar** — davr bo'yicha tayyor filtrlar, naqd / karta / o'tkazma, qarzni "to'landi" deb belgilash, CSV eksport.
- **Hisobotlar** — 7 xil diagramma, guruhlar reytingi, eng faol a'zolar, chop etish.
- **Tariflar va guruhlar**, **Xodimlar** (akkaunt va rollar), **Audit jurnali**.
- **Mijoz portali** — interaktiv a'zolik kartasi, 12 haftalik faollik xaritasi, ketma-ket faol haftalar.
- Yorug' / qorong'i / tizim mavzusi, mobil moslashuv, `Ctrl+K` tezkor qidiruv. Tizimda harakatni kamaytirish sozlamasi yoqilgan bo'lsa (`prefers-reduced-motion`), animatsiyalar o'chiriladi.
- Xavfsizlik: 5 marta xato kiritilgach hisob 15 daqiqaga bloklanadi. Ruxsatlar har bir so'rovda server tomonida qayta tekshiriladi.
