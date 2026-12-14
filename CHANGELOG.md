# O'zgarishlar jurnali

Loyihadagi barcha muhim o'zgarishlar shu faylda qayd etiladi.

Format [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) asosida, versiyalar
[Semantik versiyalash](https://semver.org/lang/ru/) (MAJOR.MINOR.PATCH) qoidasiga amal qiladi:

- **MAJOR** — orqaga mos kelmaydigan API o'zgarishi;
- **MINOR** — orqaga mos yangi imkoniyat;
- **PATCH** — orqaga mos nuqson tuzatish.

Har bir versiya Git'da annotatsiyali teg bilan belgilanadi (`git tag -a vX.Y.Z`).

## [Unreleased]

## [1.1.1] — 2026-12-14

### Security
- Parol o'zgartirilganda yoki administrator xodim parolini tiklaganda o'sha foydalanuvchining
  avval berilgan barcha JWT tokenlari bekor qilinadi ([#1](https://github.com/Diyorbek-Faxriddinov/sport-club/issues/1),
  STRIDE: Spoofing, OWASP A07). Joriy seans uzilmaydi — `POST /api/auth/password` endi yangi token qaytaradi.

### Changed
- `POST /api/auth/password`: `204 No Content` o'rniga `200 { token }`.
- Bazaga `users.token_version` ustuni qo'shildi (migratsiya `0001_token_version`).
  Yangilashda: `npm run db:migrate -w @sportklub/api`. Yangilanishdan oldin berilgan tokenlar bir marta qayta kirishni talab qiladi.

## [1.1.0] — 2026-12-14

4-topshiriq: xavfsizlik, testlash va konfiguratsiyani boshqarish.

### Security
- CSV eksportida formula in'eksiyasi bartaraf etildi: `= + - @` (va tab, CR) bilan boshlanuvchi
  matnli katakchalar oldiga `'` qo'yiladi, Excel ularni formula sifatida bajarmaydi (OWASP A03).
- Parol siyosati: 8–72 bayt, kamida bitta harf va bitta raqam. Avval 72 baytdan uzun parol
  bcrypt'da jimgina kesilib, oxiri boshqacha parol bilan ham kirish mumkin edi (OWASP A07).
- Bitta IP manzildan 15 daqiqada 30 ta muvaffaqiyatsiz kirishdan so'ng `429` qaytariladi
  (password spraying'ga qarshi). Chegara `LOGIN_IP_MAX_FAILURES` muhit o'zgaruvchisi bilan sozlanadi.
- `react-router` 7.18.4 → 7.18.7: `npm audit` topgan yuqori darajali zaifliklar (GHSA-2rq8-3rm6-2w8f,
  GHSA-qhgm-jj2j-75wj) yopildi (OWASP A06).

### Added
- `SECURITY.md` — qo'llab-quvvatlanadigan versiyalar va zaiflik haqida xabar berish tartibi.
- Qora quti testlari: parol maydoni (P-01…P-12, ekvivalent sinflar va chegaraviy qiymatlar),
  SQL in'eksiya va LIKE belgilari (S-01…S-03).
- Oq quti testlari: `passwordIssue()` va `FailureLimiter` (tarmoq qamrovi 100%).
- `CHANGELOG.md` — ushbu jurnal.
- GitHub Actions CI: tur tekshiruvi, yig'ish, testlar (MySQL 8 servisi) va `npm audit`.

### Changed
- `package-lock.json` manifestlar bilan sinxronlandi (`npm ci` uchun).
- `.gitignore`: o'qituvchi briflari (`docs/*/topshiriq*.docx`) va test qamrovi fayllari chiqarib tashlandi.

## [1.0.0] — 2026-12-14

Birinchi reliz: 1–3-topshiriqlar.

### Added
- Frontend (React 19, Vite, Tailwind v4): mijozlar, abonementlar, jadval, davomat, to'lovlar,
  hisobotlar, xodimlar, mijoz portali; demo (mock) API rejimi.
- Backend (Express 5, MySQL 8, Drizzle ORM): JWT autentifikatsiya, rollar bo'yicha ruxsatlar,
  login bloklash (5 urinish → 15 daqiqa), audit jurnali.
- Dizayn patternlari: Factory Method (eksport), Facade (abonement sotish), Observer (domen hodisalari),
  Strategy (to'qnashuv qoidalari).
- LOC va siklomatik murakkablik metrikalari skripti (`scripts/metrics.mjs`).
- 2- va 3-topshiriq hisobotlari (`docs/`).

### Fixed
- Kelajakdagi tug'ilgan sana qabul qilinardi.
- Kelajakda mashg'uloti bor murabbiyni o'chirib qo'yish mumkin edi.
- «1 zal» va «1-zal» turli zal deb hisoblanib, to'qnashuv aniqlanmasdi.
- Nilsen evristikalari bo'yicha topilgan qulaylik kamchiliklari.

## [0.1.0] — 2026-10-25

### Added
- Dastlabki prototip (loyiha g'oyasi va arxitektura qoralamasi).

[Unreleased]: https://github.com/Diyorbek-Faxriddinov/sport-club/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/Diyorbek-Faxriddinov/sport-club/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/Diyorbek-Faxriddinov/sport-club/compare/v1.0...v1.1.0
[1.0.0]: https://github.com/Diyorbek-Faxriddinov/sport-club/releases/tag/v1.0
[0.1.0]: https://github.com/Diyorbek-Faxriddinov/sport-club/commit/79bca33
