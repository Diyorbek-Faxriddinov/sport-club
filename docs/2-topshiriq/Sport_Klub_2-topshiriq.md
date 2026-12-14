# 2-topshiriq: Talablar tahlili, UML modellashtirish, arxitektura va komponentlar

**11-variant — «Sport Klub»** (5–8-amaliy mashg‘ulotlar)

| | |
|---|---|
| Fan | Dasturiy injiniringga kirish |
| Ta’lim yo‘nalishi | Dasturiy injiniring |
| Talaba | Faxriddinov Diyorbek Otabekovich |
| Guruh | 312-24 |
| Variant | 11 — «Sport Klub» |
| O‘qituvchi | Nuritdinov Nurbek |

**Variant parametrlari** :

| Parametr | Tanlov | Asos |
|---|---|---|
| Ketma-ketlik diagrammasi uchun use case | UC-01 — Mijozga abonement biriktirish (to‘lov bilan) | Eng ko‘p qatlam qatnashadi: ruxsat, validatsiya, ustma-ustlik tekshiruvi, tranzaksiya, audit |
| Arxitektura sharti | O‘zgaruvchanlik (modifiability) | 1-topshiriqdagi asosiy cheklov: klub egasi talablarni oldindan to‘liq ayta olmaydi |

---

## 1. Talablar tahlili

### 1.1. Muammo matni

1. Sport klubida mijozlar, abonementlar, to‘lovlar, mashg‘ulot jadvali va davomat alohida jadval, daftar va xabarlarda yuritiladi.
2. Natijada bir xil ma’lumot bir necha marta kiritiladi va abonementi tugagan mijozni o‘z vaqtida aniqlash qiyinlashadi.
3. Administrator bitta mijozni tekshirishga taxminan 3 daqiqa, kuniga 60 ta tekshiruvga esa 3 soatgacha vaqt sarflaydi (1-topshiriqdagi taxmin).
4. Murabbiylar davomatni mustaqil qayd etadi, jadvaldagi o‘zgarish va to‘qnashuvlar boshqalarga kech yetib boradi.
5. Klub egasi va buxgalter tushum, qarz va davomat bo‘yicha hisobotni qo‘lda yig‘adi.
6. «Sport Klub» tizimi bu ma’lumotlarni yagona bazada saqlaydi, har bir rolga faqat ruxsat etilgan amallarni beradi va har bir o‘zgarishni audit jurnaliga yozadi.
7. Klub egasi talablarni oldindan to‘liq ayta olmagani uchun tizim yangi qoida va maydonlarni kam o‘zgarish bilan qo‘shish imkonini berishi kerak.

### 1.2. Funksional talablar (v1.1)

| ID | Talab — tizim nima qilishi kerak | Ustuvorlik | Dalil (kod / test) |
|---|---|---|---|
| FR-01 | Administratorga mijoz profilini ism, telefon (majburiy), jins, tug‘ilgan sana, guruh va izoh bilan saqlash imkonini berishi kerak. | Must | `POST /clients`; test «mijoz yaratish» |
| FR-02 | Mijozni ism yoki telefonning qismi bo‘yicha qidirishi, holat va guruh bo‘yicha filtrlashi kerak. | Must | `GET /clients?search&status&groupId` |
| FR-03 | Mijoz ma’lumotini tahrirlashi; telefonni `+998 XX XXX XX XX` ko‘rinishiga keltirishi va band telefonni 409 bilan rad etishi kerak. | Must | `PUT /clients/:id`; test «takroriy telefon» |
| FR-04 | Mijozga tarif va boshlanish sanasi bilan abonement biriktirishi; tugash sanasini tarif muddatidan hisoblashi kerak. | Must | `POST /memberships` |
| FR-05 | Abonement holatini bugungi sana bo‘yicha «Faol», «Boshlanmagan» yoki «Tugagan» deb hisoblashi kerak (bazada saqlanmaydi). | Must | `services/read.ts: membershipStatus` |
| FR-06 | Tugash sanasi boshlanishdan oldin bo‘lgan abonementni 422 bilan rad etishi kerak. | Must | zod `refine` + `CHECK end_date >= start_date` |
| FR-06a | *Yangi.* Mijozning mavjud abonementi bilan ustma-ust tushgan yangi abonementni 409 bilan rad etib, mos boshlanish sanasini taklif qilishi kerak. | Must | test «abonement: … ustma-ust» |
| FR-07 | To‘lovni summa (> 0), usul (naqd, karta, o‘tkazma), holat (to‘langan, kutilmoqda) va sana bilan qayd etishi; kelajak sanasini rad etishi kerak. | Must | `POST /payments`; test «to‘lovlar» |
| FR-07a | *Yangi.* Abonement va uning to‘lovini bitta tranzaksiyada saqlashi kerak (`recordPayment`). | Must | `routes/memberships.ts` |
| FR-08 | Mijoz profilida abonement, to‘lov va davomat tarixini ko‘rsatishi kerak. | Should | `GET /clients/:id` |
| FR-09 | Mashg‘ulotni nom, sana, vaqt, guruh, murabbiy, zal va sig‘im bilan kiritishi; 12 haftagacha haftalab takrorlashi kerak. | Must | `POST /classes` (`repeatWeeks`) |
| FR-10 | Tugash vaqti boshlanishdan keyin bo‘lishini tekshirishi kerak. | Must | zod `refine` + `CHECK end_time > start_time` |
| FR-11 | *O‘zgardi.* Murabbiy, zal yoki guruh bo‘yicha vaqt to‘qnashuvini 409 bilan ko‘rsatishi; administrator tasdiqlasa (`force`), baribir saqlashi kerak. | Must (avval Should) | test «jadval: to‘qnashuv → 409, force» |
| FR-12 | Jadvalni sana oralig‘i, guruh yoki murabbiy bo‘yicha ko‘rsatishi kerak. | Must | `GET /classes?from&to` |
| FR-13 | Murabbiyga faqat o‘z mashg‘ulotlarini ko‘rsatishi, boshqasiga 403 qaytarishi kerak. | Must | test «murabbiy: faqat o‘z mashg‘ulotlari» |
| FR-14 | *O‘zgardi (nomlar).* Davomatni «Keldi», «Kechikdi» yoki «Kelmadi» deb belgilashi va belgini olib tashlash imkonini berishi kerak. | Must | `PUT /classes/:id/attendance` |
| FR-15 | Bir mijoz va bir mashg‘ulot uchun bittadan ortiq davomat yozuvi yaratmasligi kerak. | Must | `UNIQUE(class_id, client_id)` |
| FR-15a | *Yangi.* Kelajakdagi mashg‘ulot uchun davomatni 422 bilan rad etishi kerak. | Must | test «davomat: … kelajakka taqiq» |
| FR-16 | Tanlangan davr bo‘yicha davomat statistikasini (guruh, hafta kuni, eng faol a’zolar) chiqarishi kerak. | Should | `GET /reports/overview` |
| FR-17 | Mijozlarning abonement holati bo‘yicha sonini ko‘rsatishi kerak. | Should | `GET /dashboard/summary` |
| FR-18 | To‘lovlarni davr, holat va usul bo‘yicha filtrlashi va jami summalarni ko‘rsatishi kerak. | Should | `GET /payments` (`totals`) |
| FR-19 | *O‘zgardi.* Besh rolni qo‘llab-quvvatlashi kerak: Administrator, Murabbiy, Klub egasi, Buxgalter, Mijoz. | Must | `shared/roles.ts: ROLES` |
| FR-20 | Rolga ruxsat berilmagan amalni 403 bilan rad etishi kerak (17 ta ruxsat matritsasi). | Must | `shared/roles.ts: PERMISSIONS`; 4 ta rol testi |
| FR-21 | Noto‘g‘ri login yoki parolda tizimga kiritmasligi va umumiy xabar bilan qolgan urinishlar sonini ko‘rsatishi kerak. | Must | test «noto‘g‘ri parol → 401» |
| FR-22 | *O‘zgardi (Could → Must).* Har bir yaratish, tahrirlash, o‘chirish, kirish va davomat saqlashni audit jurnaliga yozishi kerak. | Must | `lib/audit.ts`; test «audit jurnali» |
| FR-23 | *O‘zgardi (Could → Must).* Mijozga o‘z abonementi, to‘lov va davomat tarixini shaxsiy kabinetda ko‘rsatishi kerak. | Must | `GET /portal/me` |
| FR-24 | *O‘zgardi (Could → Must).* Mijozga faqat o‘z guruhining jadvalini ko‘rsatishi kerak. | Must | test «mijoz: portal va faqat o‘z guruhi» |
| FR-25 | Foydalanuvchiga tizimdan chiqish imkonini berishi; token muddati (8 soat) o‘tgach qayta kirishni talab qilishi kerak. | Must | `JWT_EXPIRES_IN=8h`, `onUnauthorized → logout` |
| FR-26 | *Yangi.* Tariflar (muddat, narx, tashrif limiti) va guruhlar katalogini yuritishi; sotilgan tarifni o‘chirishni 409 bilan rad etishi kerak. | Must | `routes/catalog.ts`; test «katalog» |
| FR-27 | *Yangi.* Administratorga xodim akkauntlarini yaratish, rol berish va o‘chirib qo‘yish imkonini berishi; administrator o‘z rolini o‘zgartira olmasligi kerak. | Must | `routes/users.ts`; test «xodimlar» |
| FR-28 | *Yangi, rejada.* Abonement tugashiga 3 kun qolganda mijozga SMS yoki Telegram orqali eslatma yuborishi kerak (3 kun — taxminiy qiymat). | Could | Hali bajarilmagan |

**v1.0 → v1.1 o‘zgarishlari.** 6 ta yangi talab qo‘shildi (FR-06a, FR-07a, FR-15a, FR-26, FR-27, FR-28). 6 ta talabning ustuvorligi yoki mazmuni ishlab turgan prototipdan keyin o‘zgardi (FR-11, FR-14, FR-19, FR-22, FR-23, FR-24). «IT mas’uli» alohida rol sifatida kiritilmadi: uning vazifalarini Administrator bajaradi. Bu o‘zgarishlarning o‘zi 1-topshiriqdagi farazni tasdiqlaydi: talablar prototip ko‘rsatilgandan keyin aniqlashadi.

### 1.3. Nofunksional talablar

| ID | Xarakteristika (ISO/IEC 25010) | O‘lchanadigan talab | O‘lchash usuli | Holat |
|---|---|---|---|---|
| NFR-01 | Samaradorlik — vaqt | 20 ta bir vaqtdagi foydalanuvchida mijoz qidiruvi so‘rovlarining 95% i 2 soniyadan kam vaqtda javob qaytarishi kerak. | Yuklama testi, 100 ta so‘rov, 95-persentil | O‘lchanmagan |
| NFR-04 | Ishonchlilik — mavjudlik | Rejalashtirilgan 8 soatlik ish vaqtining kamida 99% ida asosiy oqimlar ishlashi kerak. | `GET /api/health` ni har daqiqada tekshirish | O‘lchanmagan |
| NFR-05 | Ishonchlilik — tiklanish | Zaxira nusxadan tiklash 30 daqiqada yakunlanishi kerak. | `mysqldump` → tiklash → yozuvlar sonini solishtirish | O‘lchanmagan |
| NFR-06 | Xavfsizlik — maxfiylik | Ruxsat berilmagan amallar bo‘yicha sinovlarning 100% ida 403 qaytishi kerak. | Rol × endpoint testlari | 4 ta rol testi o‘tadi |
| NFR-07 | Xavfsizlik — haqiqiylik | 5 ta ketma-ket xato kirishdan keyin hisob 15 daqiqaga bloklanishi kerak; bloklash server qayta ishga tushganda ham saqlanishi kerak. | Avtomatik test | Test o‘tadi (`429`) |
| NFR-08 | Moslashuvchanlik — o‘rnatish | Toza muhitda `npm install` → `db:setup` → `dev:full` 30 daqiqadan kam vaqt olishi kerak. | Yangi kompyuterda vaqtni o‘lchash | O‘lchanmagan |
| NFR-10 | Foydalanish — xatolardan himoya | Noto‘g‘ri sana va vaqt kiritilgan sinovlarning 100% ida saqlash rad etilib, maydon ostida aniq xabar chiqishi kerak. | Chegaraviy qiymatlar testi | Testlar o‘tadi (422) |
| NFR-13 | *Yangi.* Saqlab qolish — o‘zgaruvchanlik | Domen qoidasini o‘zgartirish (masalan, abonementni muzlatish) ko‘pi bilan 6 ta faylni va 8 ish soatini talab qilishi kerak; demo va haqiqiy API bir xil javob qaytarishi kerak. | O‘zgarish bo‘yicha fayllar va vaqt hisobi; mavjud testlar | 4.3-bo‘limda baholangan |

---

## 2. UML modellari

### 2.1. Use case diagrammasi

Diagrammada 6 ta aktor bor: 5 tasi foydalanuvchi rollari, bittasi tashqi tizim (SMS/Telegram xizmati). Use case'lar soni 17 ta. Tizim chegarasi «Sport Klub tizimi» to‘rtburchagi bilan ko‘rsatilgan.

![Use case diagrammasi](diagrams/01-use-case.png)

- **«include»** — har doim bajariladigan qism: kirishda rol va ruxsat tekshiriladi; abonement biriktirishda ustma-ustlik tekshiriladi; jadvalni boshqarishda to‘qnashuv tekshiriladi.
- **«extend»** — shart bajarilgandagina qo‘shiladigan qism: «To‘lovni qabul qilish» faqat `recordPayment = true` bo‘lganda; «To‘qnashuvga qaramay saqlash» faqat to‘qnashuv topilib, administrator tasdiqlaganda.
- «Abonement tugashini eslatish» use case'i — rejalashtirilgan funksiya (FR-28); u tashqi tizim aktori orqali bajariladi.

### 2.2. UC-01 spetsifikatsiyasi — Mijozga abonement biriktirish

| Band | Mazmun |
|---|---|
| Asosiy aktor | Administrator (`memberships.manage` ruxsati faqat shu rolda) |
| Maqsad | Mijozga tarif bo‘yicha abonement rasmiylashtirish va kerak bo‘lsa to‘lovni shu joyda qabul qilish |
| Oldshartlar | Administrator tizimga kirgan va tokeni amal qiladi; mijoz bazada mavjud; tanlanadigan tarif sotuvda (`isActive = true`) |
| Keyingi shart (muvaffaqiyat) | Abonement va (tanlangan bo‘lsa) to‘lov bitta tranzaksiyada saqlangan; ikkala amal audit jurnaliga yozilgan; mijoz holati yangilangan |
| Keyingi shart (muvaffaqiyatsizlik) | Bazada hech qanday yarimta yozuv qolmaydi (tranzaksiya bekor qilinadi) |
| Bog‘liq talablar | FR-04, FR-05, FR-06, FR-06a, FR-07, FR-07a, FR-20, FR-22 |

**Asosiy oqim** (qavs ichida — 2.4-bo‘limdagi ketma-ketlik diagrammasining xabar raqamlari):

1. Administrator mijozni, tarifni, boshlanish sanasini, «to‘lovni qabul qilish» belgisini va to‘lov usulini tanlaydi (1).
2. Tizim tugash sanasini va narxni tanlangan tarifdan to‘ldiradi (2).
3. Administrator «Saqlash» tugmasini bosadi (3).
4. Tizim so‘rovni token bilan serverga yuboradi (4–6).
5. Tizim tokenni tekshiradi va foydalanuvchini bazadan qayta o‘qiydi (7).
6. Tizim `memberships.manage` ruxsatini tekshiradi (8–9).
7. Tizim kiritilgan ma’lumotni umumiy zod sxemasi bilan tekshiradi (10–11).
8. Tizim mijoz mavjudligini va tarif sotuvda ekanini tekshiradi (12–15).
9. Tizim tranzaksiya ochadi va shu mijozning ustma-ust abonementini qulflab tekshiradi (16–17).
10. Tizim abonementni saqlaydi va audit yozadi (18–20).
11. Belgi qo‘yilgan bo‘lsa, tizim bugungi sana bilan «to‘langan» to‘lov yozuvini saqlaydi va audit yozadi (21–23).
12. Tizim abonementni holat, qolgan kunlar va to‘langan summa bilan qaytaradi; ro‘yxatlar yangilanadi va muvaffaqiyat xabari chiqadi (24–30).

**Muqobil oqim A1 — ustma-ust abonement** (9-qadamda): tizim mijozning shu davrdagi boshqa abonementini topadi. U 409 javobini qaytaradi va tranzaksiyani bekor qiladi. Boshlanish sanasi maydoni ostida xabar va tavsiya etilgan sana (mavjud abonement tugashidan keyingi kun) chiqadi. Administrator sanani o‘zgartirib, 3-qadamga qaytadi (31–36).

**Muqobil oqim A2 — to‘lov keyinroq**: 1-qadamda belgi qo‘yilmaydi. 11-qadam o‘tkazib yuboriladi va abonement «to‘lanmagan» (`paidAmount = 0`) bo‘lib saqlanadi.

**Istisno oqimlari:**

- E1 — ruxsat yo‘q (6-qadam): 403 qaytadi, asosiy oqim to‘xtaydi.
- E2 — validatsiya xatosi (7-qadam): 422 qaytadi va `issues` ro‘yxatidagi maydonlar belgilanadi.
- E3 — tarif sotuvda emas (8-qadam): 422 «Bu tarif sotuvda emas» qaytadi.

### 2.3. Sinf diagrammasi

Domen modeli ma’lumotlar bazasi sxemasi (`apps/api/src/db/schema.ts`) va DTO tiplari (`packages/shared/src/types.ts`) asosida chizildi. Yopiq atributlar «–», ochiq amallar «+» bilan belgilangan. Karraliklar FK va noyob indekslardan olingan. Masalan, `User 0..1 — 0..1 Client` munosabati `users.client_id UNIQUE` dan kelib chiqadi.

![Sinf diagrammasi: domen modeli](diagrams/02-class-domain.png)

Hisoblanadigan amallar (`Membership.status()`, `daysLeft()`, `paidAmount()`, `Client.debt()`) bazada saqlanmaydi. Ular har so‘rovda `services/read.ts` da hisoblanadi (`docs/API.md`, «Hisoblanadigan maydonlar»). Kompozitsiya (`*--`) FK dagi `ON DELETE CASCADE` ga mos: mijoz o‘chirilsa, uning abonementlari ham o‘chadi; mashg‘ulot o‘chirilsa, davomat belgilari o‘chadi.

UC-01 ni bajaradigan sinflar qatlamlar bo‘yicha alohida diagrammada ko‘rsatildi. `HttpApi` va `MockApi` bitta `Api.memberships` interfeysini amalga oshiradi. Shu sababli UI kodi qaysi rejimda ishlayotganini bilmaydi.

![Sinf diagrammasi: UC-01 ishtirokchilari](diagrams/03-class-uc01.png)

### 2.4. Ketma-ketlik diagrammasi (UC-01)

Diagramma 2.2-bo‘limdagi asosiy oqim va A1 muqobil oqimga qadamma-qadam mos chizildi. Tranzaksiya chegarasi `group`, ixtiyoriy to‘lov esa `opt` bloki bilan ko‘rsatilgan.

![Ketma-ketlik diagrammasi: UC-01](diagrams/04-sequence-uc01.png)

### 2.5. Izchillik tekshiruvi

Ketma-ketlik diagrammasidagi har bir chaqiruv xabari sinf diagrammasidagi amal bilan solishtirildi. Javob xabarlari (qaytgan qiymatlar) chaqiruv qatoriga birlashtirildi.

| № | Xabar (yuboruvchi → qabul qiluvchi) | Sinf diagrammasidagi amal | Mos |
|---|---|---|---|
| 1, 3 | Administrator → MembershipFormModal: ma’lumot, Saqlash | `MembershipFormModal.submit()` | Ha |
| 2 | MembershipFormModal: tugash sanasi va narxni to‘ldirish | `Plan.endDateFor(start)` (domen modeli), `Plan.price` | Ha |
| 4 | MembershipFormModal → useCreateMembership: `mutate(input)` | `useCreateMembership.mutate()` | Ha |
| 5 | useCreateMembership → HttpApi: `create(input)` | `Api.memberships.create()` | Ha |
| 6 | HttpApi → AuthGuard: `POST /api/memberships` | `HttpApi.request()` | Ha |
| 7 | AuthGuard: `authenticate(req)` | `AuthGuard.authenticate()` | Ha |
| 8 | AuthGuard: `allow("memberships.manage")` | `AuthGuard.allow()` → `PERMISSIONS.can()` | Ha |
| 9 | AuthGuard → MembershipsRouter: `create(req, res)` | `MembershipsRouter.create()` | Ha |
| 10–11 | MembershipsRouter → Validator: `validate(schema, body)` | `Validator.validate()`, `membershipInputSchema.safeParse()` | Ha |
| 12–13 | → MembershipRepository: `findClient(clientId)` | `MembershipRepository.findClient()` | Ha |
| 14–15 | → MembershipRepository: `findPlan(planId)` | `MembershipRepository.findPlan()` | Ha |
| 16–17 | → MembershipRepository: `findOverlapping(…)` | `MembershipRepository.findOverlapping()` | Ha |
| 18–19 | → MembershipRepository: `insertMembership(m)` | `MembershipRepository.insertMembership()` | Ha |
| 20, 23 | → AuditLog: `audit(…)` | `AuditLog.audit()` | Ha |
| 21–22 | → MembershipRepository: `insertPayment(p)` | `MembershipRepository.insertPayment()` | Ha |
| 24–25 | → ReadService: `loadMemberships(where)` | `ReadService.loadMemberships()`; natijada `Membership.status()`, `daysLeft()`, `paidAmount()` | Ha |
| 26–27 | 201 javob → HttpApi → useCreateMembership | `Api.memberships.create()` qaytaradigan `Membership` | Ha |
| 28 | useCreateMembership: so‘rovlar keshini yangilash | Birinchi variantda **yo‘q edi** → `useCreateMembership.invalidate(keys)` qo‘shildi | Tuzatildi |
| 29–30 | useCreateMembership → UI → Administrator: xabar | `MembershipFormModal.submit()` natijasi | Ha |
| 31–36 | A1: 409 javob va `ApiError` | `findOverlapping()`; frontend `ApiError` sinfi (`errors.ts`) | Ha |

**Topilgan nomuvofiqliklar va tuzatishlar:**

1. **Diagrammalar o‘rtasida.** 28-xabar («so‘rovlar keshini yangilash») sinf diagrammasining birinchi variantida hech qaysi amalga mos kelmasdi. Kodda bu `useApiMutation` ichidagi `onSuccess → invalidateQueries` bilan bajariladi. Tuzatish: `useCreateMembership` sinfiga `– invalidate(keys: QueryKey[]): void` amali qo‘shildi, ketma-ketlik diagrammasida xabar `invalidate([...])` deb qayta nomlandi.
2. **Model va kod o‘rtasida.** `MembershipRepository` — mantiqiy sinf. Kodda bunday sinf yo‘q: Drizzle so‘rovlari to‘g‘ridan-to‘g‘ri `routes/memberships.ts` ichida yozilgan. Bu farq diagrammada `<<drizzle>>` stereotipi bilan belgilandi. Biznes qoidasini routerdan ajratish 4.3-bo‘limda refaktoring sifatida bajarildi.

---

## 3. Arxitektura

### 3.1. Sifat jarayonlari (quality attribute scenarios)

Har bir jarayon oltita qismdan iborat: manba, stimul, muhit, artefakt, javob va javob o‘lchovi.

**QS-1. O‘zgaruvchanlik — variantning arxitektura sharti** (NFR-13)

| Qism | Mazmun |
|---|---|
| Manba | Klub egasi |
| Stimul | Prototipni ko‘rgach yangi qoida so‘raydi: «abonementni vaqtincha muzlatish» |
| Muhit | Ishlab chiqish vaqti, navbatdagi sprint |
| Artefakt | `packages/shared` (tip, sxema, qoida), DB sxemasi va migratsiya, abonement routeri, mock server, abonement oynasi |
| Javob | Qoida bir marta `packages/shared` da yoziladi; demo va haqiqiy API uni bir xil chaqiradi; UI `Api` kontrakti orqali o‘zgarishsiz ishlaydi |
| Javob o‘lchovi | ≤ 6 fayl o‘zgaradi; ≤ 8 ish soati; mavjud 26 ta test va yangi birlik testlari o‘tadi |
| Taktikalar | Yagona manba (umumiy sxema va ruxsatlar), umumiy interfeys (`Api`), qatlamlash, kechiktirilgan bog‘lash (`VITE_API_MODE`) |

**QS-2. Xavfsizlik — parolni tanlab topishga urinish** (NFR-06, NFR-07)

| Qism | Mazmun |
|---|---|
| Manba | Loginni biladigan begona shaxs |
| Stimul | Ketma-ket noto‘g‘ri parollar bilan kirishga urinadi |
| Muhit | Oddiy ish rejimi; server oraliqda qayta ishga tushishi mumkin |
| Artefakt | `routes/auth.ts`, `login_attempts` jadvali, `lib/auth.ts` |
| Javob | 5-urinishdan keyin hisob 15 daqiqaga bloklanadi; mavjud bo‘lmagan login uchun ham bcrypt ishlaydi |
| Javob o‘lchovi | 6-urinish 100% hollarda 429 bilan rad etiladi; bloklash qayta ishga tushirishdan keyin ham saqlanadi (test «5 xato urinish → 429») |
| Taktikalar | Hujumni aniqlash va cheklash, holatni bazada saqlash, javob vaqtini tenglashtirish, har so‘rovda foydalanuvchini qayta o‘qish |

**QS-3. Samaradorlik — mijoz qidiruvi** (NFR-01)

| Qism | Mazmun |
|---|---|
| Manba | 20 ta bir vaqtda ishlayotgan xodim |
| Stimul | Ism yoki telefon bo‘yicha qidiruv so‘rovlari |
| Muhit | Oddiy yuklama, 1 yillik demo ma’lumot (58 mijoz) |
| Artefakt | `GET /clients` (`full_name LIKE '%…%'`, telefon bo‘yicha `LIKE`), MySQL ulanishlar puli (10 ta) |
| Javob | Natija sahifalab qaytariladi (`page`, `pageSize`); so‘rov parametrli va bitta SQL bilan bajariladi |
| Javob o‘lchovi | 95-persentil < 2 soniya. **Hali o‘lchanmagan** — keyingi sprintda yuklama testi bilan tekshiriladi |
| Xavf | Boshida `%` bo‘lgan `LIKE` `clients_full_name_idx` indeksidan foydalana olmaydi: 58 mijozda bu sezilmaydi, lekin mijozlar minglab bo‘lsa FULLTEXT indeks yoki prefiks qidiruv kerak bo‘ladi |
| Taktikalar | Sahifalash, ulanishlar puli, so‘rovlarni kamaytirish; kerak bo‘lsa — FULLTEXT indeks |

### 3.2. Arxitektura uslubini tanlash

| Mezon | Qatlamli (klient–server, 3 qatlam) | MVC (server tomonida) | Mikroservislar | Hodisaga asoslangan |
|---|---|---|---|---|
| O‘zgaruvchanlik (shart) | Yuqori: qatlamlar va umumiy kontrakt orqali | O‘rta: model va ko‘rinish bir serverda bog‘langan | Yuqori, lekin kontraktlar xizmatlar bo‘ylab tarqaladi | O‘rta: hodisalar oqimini kuzatish qiyin |
| Tranzaksiya yaxlitligi (abonement + to‘lov) | Bitta MB, bitta tranzaksiya | Bitta MB | Taqsimlangan tranzaksiya yoki saga kerak | Yakuniy moslik, darhol emas |
| Xavfsizlik nazorati | Bitta joyda: `authenticate` + `allow` | Bitta joyda | Har xizmatda yoki shlyuzda takrorlanadi | Har iste’molchida tekshirish kerak |
| 4 kishilik jamoa va 10 hafta | Mos | Mos | Ortiqcha murakkab | Ortiqcha murakkab |
| Joylashtirish | 2 jarayon + MySQL | 1 jarayon + MySQL | Ko‘p konteyner, orkestratsiya | Xabar brokeri qo‘shimcha |
| Offline demo (mock rejim) | Kontrakt tufayli oson | Qiyin: UI serverda chiziladi | Qiyin | Qiyin |

**Tanlov: qatlamli klient–server arxitekturasi va umumiy kontrakt.** Taqdimot qatlami (React SPA), ilova qatlami (Express routerlari, `lib/`), ma’lumot qatlami (`services/read.ts`, Drizzle, MySQL) aniq ajratilgan. Barcha qatlamlar uchun umumiy tiplar va qoidalar `packages/shared` da saqlanadi. Asosiy sabablar — arxitektura sharti (o‘zgaruvchanlik) va abonement bilan to‘lovni bitta tranzaksiyada saqlash talabi (FR-07a). Kelajakda SMS/Telegram eslatmalari (FR-28) uchun hodisaga asoslangan kichik qism (navbat yoki rejalashtirilgan vazifa) qo‘shilishi mumkin. Bu asosiy uslubni o‘zgartirmaydi.

### 3.3. Arxitektura diagrammasi (C4, konteyner darajasi)

![C4 konteyner diagrammasi](diagrams/05-c4-container.png)

| Konteyner | Texnologiya | Vazifasi |
|---|---|---|
| Veb-ilova (SPA) | React 19, Vite, TanStack Query, Tailwind v4 | Rolga mos sahifalar; `Api` kontrakti orqali ma’lumot oladi |
| Demo API (mock) | TypeScript, `localStorage` | `VITE_API_MODE=mock` da backendsiz to‘liq namoyish |
| REST API | Node.js 22, Express 5, zod, JWT, helmet | Autentifikatsiya, ruxsat, validatsiya, biznes qoidalari, audit |
| Ma’lumotlar bazasi | MySQL 8, Drizzle migratsiyalari | 10 ta jadval; FK, CHECK va noyob indekslar |
| SMS/Telegram xizmati | Tashqi tizim (rejada) | Abonement tugashi haqida eslatma (FR-28) |

---

## 4. Komponentlar va refaktoring

### 4.1. Komponentlar

Backend 7 ta komponentga ajratildi. Har biri o‘z routeri va yordamchi modullariga ega va frontend uchun bitta interfeys beradi.

![Komponent diagrammasi](diagrams/06-components.png)

| Komponent | Mas’uliyati | Ichidagi sinf va modullar | Bajaradigan talablar |
|---|---|---|---|
| K1 Autentifikatsiya va ruxsatlar | Kirish, token, parolni o‘zgartirish, bloklash, rol tekshiruvi | `routes/auth.ts`, `lib/auth.ts` (`authenticate`, `allow`, `signToken`), `shared/roles.ts`, `LoginAttempt` | FR-19, FR-20, FR-21, FR-25; NFR-06, NFR-07 |
| K2 Mijozlar | Mijoz profili, qidiruv, filtr, mijoz kartasi | `routes/clients.ts`, `Client`, `clientInputSchema`, `loadClients` | FR-01, FR-02, FR-03, FR-08 |
| K3 Abonementlar va katalog | Abonement biriktirish, ustma-ustlik, tariflar va guruhlar | `routes/memberships.ts`, `routes/catalog.ts`, `Membership`, `Plan`, `Group`, `loadMemberships` | FR-04, FR-05, FR-06, FR-06a, FR-07a, FR-26 |
| K4 Jadval va davomat | Mashg‘ulotlar, takrorlash, to‘qnashuv, ro‘yxat, davomat | `routes/classes.ts` (`findConflicts`, `ownSession`), `ClassSession`, `Attendance`, `loadRoster` | FR-09 – FR-15a |
| K5 Moliya va hisobotlar | To‘lovlar, qarz, bosh sahifa KPI'lari, 7 ta hisobot | `routes/payments.ts`, `routes/reports.ts`, `routes/dashboard.ts`, `Payment` | FR-07, FR-16, FR-17, FR-18 |
| K6 Xodimlar va audit | Xodim akkauntlari, audit yozish va ko‘rish | `routes/users.ts`, `routes/audit.ts`, `lib/audit.ts`, `User`, `AuditEntry` | FR-22, FR-27 |
| K7 Mijoz portali | Mijozning o‘z ma’lumotlari va guruh jadvali | `routes/portal.ts`, `PortalData` | FR-23, FR-24 |

### 4.2. Interfeyslar

Tashqi interfeyslar `apps/web/src/api/contract.ts` dagi `Api` interfeysidan olingan. Uni `HttpApi` (REST) va `MockApi` (demo) amalga oshiradi. K1 va K6 ning ichki interfeyslari backend komponentlari o‘rtasida ishlatiladi.

| Komponent | Interfeys | Amallar (TypeScript imzolari) |
|---|---|---|
| K1 | `IAuth` | `login(input: LoginInput): Promise<AuthSession>`; `me(): Promise<User>`; `changePassword(input: ChangePasswordInput): Promise<void>` |
| K1 (ichki) | `IAccessControl` | `can(role: Role, p: Permission): boolean`; `allow(p: Permission): RequestHandler` |
| K2 | `IClients` | `list(q: ClientQuery): Promise<Paginated<Client>>`; `get(id): Promise<ClientDetail>`; `create(input)`, `update(id, input)`: `Promise<Client>`; `remove(id): Promise<void>` |
| K3 | `IMemberships` | `list(q: MembershipQuery): Promise<Paginated<Membership>>`; `create(input: MembershipInput): Promise<Membership>`; `remove(id): Promise<void>` |
| K3 | `ICatalog` | `plans.list/create/update/remove`; `groups.list/create/update/remove` |
| K4 | `ISchedule` | `list(q: ClassQuery): Promise<ClassSession[]>`; `create(input): Promise<ClassSession[]>`; `update`, `remove`; `roster(id): Promise<Roster>`; `saveAttendance(id, input: AttendanceInput): Promise<Roster>` |
| K5 | `IFinance` | `payments.list(q): Promise<PaymentList>`; `payments.create(input)`; `payments.markPaid(id)`; `payments.remove(id)`; `reports.overview(range: DateRange)`; `dashboard.summary()`; `dashboard.coach()` |
| K6 | `IStaff` | `list(): Promise<User[]>`; `coaches(): Promise<CoachOption[]>`; `create(input: UserInput)`; `update(id, input: UserUpdateInput)` |
| K6 | `IAuditLog` | `list(q: AuditQuery): Promise<Paginated<AuditEntry>>`; ichki: `audit(userId, action, entity, entityId, summary, ex?): Promise<void>` |
| K7 | `IPortal` | `me(): Promise<PortalData>` |

Jami 10 ta interfeys va 40 dan ortiq amal bor. Shart bo‘yicha har komponentga kamida 1 ta interfeys va jami kamida 5 ta amal kerak edi.

### 4.3. Refaktoring

**Kod hidi: takrorlangan kod va «shotgun surgery».** Abonement yaratishning biznes qoidalari ikki joyda deyarli so‘zma-so‘z yozilgan:

- `apps/api/src/routes/memberships.ts` — ustma-ustlik sharti `lte(startDate, v.endDate) && gte(endDate, v.startDate)`, 409 xabari matni va `startDate` maydoni xabari;
- `apps/web/src/api/mock/server.ts` — aynan shu shart `m.startDate <= v.endDate && m.endDate >= v.startDate` va aynan shu xabar matni.

Abonement holatini hisoblash (`membershipStatus`) ham `services/read.ts` da va mock serverda alohida yozilgan. Natijada QS-1 dagi «abonementni muzlatish» kabi har bir yangi qoida kamida ikki joyda bir xil o‘zgartirilishi kerak bo‘ladi. Bittasi unutilsa, demo rejim va haqiqiy API turlicha ishlay boshlaydi. Bu arxitektura shartiga (o‘zgaruvchanlik) bevosita zid.

**Usul: Extract Function + Move Function** (M. Fowler, «Refactoring»). Sof qoidalar `packages/shared/src/rules.ts` ga ko‘chirildi. API ham, mock server ham shu funksiyalarni chaqiradi.

```ts
// packages/shared/src/rules.ts (yangi)
export function membershipStatus(start: ISODate, end: ISODate, today: ISODate): MembershipStatus {
  return today < start ? 'upcoming' : today > end ? 'expired' : 'active';
}
export function spansOverlap(a: DateSpan, b: DateSpan): boolean {
  return a.startDate <= b.endDate && a.endDate >= b.startDate;
}
export function findOverlap<T extends DateSpan>(existing: readonly T[], next: DateSpan): T | undefined {
  return existing.find((m) => spansOverlap(m, next));
}
export function overlapMessage(o: DateSpan): string { /* 409 matni — bitta joyda */ }
```

**Oldin** (`routes/memberships.ts`, tranzaksiya ichida):

```ts
const [overlap] = await tx.select({ startDate: memberships.startDate, endDate: memberships.endDate })
  .from(memberships)
  .where(and(eq(memberships.clientId, v.clientId), lte(memberships.startDate, v.endDate), gte(memberships.endDate, v.startDate)))
  .limit(1).for('update');
if (overlap) throw fieldError(409, `Bu davrda mijozning boshqa abonementi bor (...)`, 'startDate', 'Mavjud abonement bilan ustma-ust');
```

**Keyin:**

```ts
const existing = await tx.select({ startDate: memberships.startDate, endDate: memberships.endDate })
  .from(memberships).where(eq(memberships.clientId, v.clientId)).for('update');
const overlap = findOverlap(existing, v);
if (overlap) throw fieldError(409, overlapMessage(overlap), 'startDate', OVERLAP_FIELD_MESSAGE);
```

Mock serverda ham xuddi shu ikki qator ishlatiladi: `findOverlap(db.memberships.filter((m) => m.clientId === v.clientId), v)`.

**Nima saqlab qolindi.** Qulflash (`SELECT … FOR UPDATE`) API'da tranzaksiya ichida qoladi, shuning uchun parallel so‘rovlarda ham ikki abonement ustma-ust saqlanmaydi. O‘zgargan narsa shuki, endi mijozning barcha abonementlari qulflanadi (bitta mijozda odatda bir necha yozuv bo‘ladi).

**Tekshiruv.** `rules.ts` uchun 3 ta birlik testi yozildi (holat chegaralari, ustma-ustlik chegarasi, xabar matni). Ular MySQL'siz ishlaydi va o‘tdi (3/3). Refaktoringni loyihaga qo‘llagandan keyin 26 ta integratsion test qayta ishga tushirilishi kerak (`npm test`). Ulardan «abonement: … ustma-ust» testi 409 javobining o‘zgarmaganini tasdiqlaydi.

**Natija (QS-1 bo‘yicha).** «Abonementni muzlatish» kabi yangi qoida endi bitta joyda yoziladi. Taxminiy o‘zgarishlar: `rules.ts`, `schemas.ts`, `types.ts`, `db/schema.ts` va migratsiya, abonement oynasi — 5–6 ta fayl. Oldin bunga qo‘shimcha ravishda mock server ham qo‘lda o‘zgartirilishi kerak edi.

**Qolgan ish.** Jadval to‘qnashuvlari (`findConflicts` va mock'dagi `classConflicts`) ham xuddi shunday takrorlangan. Ular keyingi qadamda xuddi shu usul bilan `rules.ts` ga ko‘chiriladi.

---

## Xulosa

2-topshiriqda «Sport Klub» tizimining talablari ishlab turgan kod asosida qayta ko‘rib chiqildi va v1.1 ga yangilandi: 6 ta yangi talab qo‘shildi, 6 tasi o‘zgartirildi. Use case, sinf va ketma-ketlik diagrammalari kodning haqiqiy sinflari va endpointlaridan chizildi, shuning uchun model va dastur bir-biriga mos. Izchillik tekshiruvida diagrammalar o‘rtasida bitta nomuvofiqlik (keshni yangilash amali) topilib tuzatildi, model va kod o‘rtasidagi farq esa alohida qayd etildi. Variantning arxitektura sharti — o‘zgaruvchanlik — qatlamli klient–server uslubi va `packages/shared` dagi umumiy kontrakt orqali ta’minlanadi. Sifat jarayonlaridan xavfsizlik testlar bilan tasdiqlangan, samaradorlik esa hali o‘lchanmagan. Tizim 7 ta komponentga ajratildi va ularning har biri kamida bitta interfeysga ega. Refaktoringda demo va haqiqiy API'da takrorlangan biznes qoidalari bitta modulga ko‘chirildi va bu arxitektura shartini kodda mustahkamladi.

## Adabiyotlar

1. Sommerville I. *Software Engineering.* 10th ed. Pearson, 2016.
2. Pressman R. S., Maxim B. R. *Software Engineering: A Practitioner’s Approach.* 9th ed. McGraw-Hill, 2019.
3. Bass L., Clements P., Kazman R. *Software Architecture in Practice.* 4th ed. Addison-Wesley, 2021.
4. Fowler M. *Refactoring: Improving the Design of Existing Code.* 2nd ed. Addison-Wesley, 2018.
5. Object Management Group. *Unified Modeling Language (UML), Version 2.5.1.* 2017.
6. Brown S. *The C4 model for visualising software architecture.* c4model.com.
7. ISO/IEC 25010:2023. *Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — Product quality model.*
8. Cockburn A. *Writing Effective Use Cases.* Addison-Wesley, 2000.
