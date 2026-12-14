# Xavfsizlik siyosati

## Qo'llab-quvvatlanadigan versiyalar

| Versiya | Xavfsizlik tuzatishlari |
|---|---|
| 1.1.x | ✅ |
| 1.0.x | ❌ — 1.1 ga yangilang (parol siyosati va CSV in'eksiyasi tuzatilgan) |
| < 1.0 | ❌ |

## Zaiflik haqida xabar berish

Zaiflik topsangiz, uni ochiq Issue sifatida **e'lon qilmang**. GitHub'dagi
**Security → Report a vulnerability** (yopiq xabar) orqali yuboring va quyidagilarni yozing:

1. zaiflik turi va ta'sir doirasi (qaysi ma'lumot yoki funksiya xavf ostida);
2. qayta hosil qilish qadamlari (so'rov, kiritilgan qiymat, kutilgan va haqiqiy natija);
3. versiya (`git describe --tags`) va muhit.

Javob muddati — 3 ish kuni. Tasdiqlangan zaiflik alohida tarmoqda tuzatiladi, test bilan
yopiladi va [CHANGELOG.md](CHANGELOG.md) dagi **Security** bo'limida qayd etiladi.

## Ishlab chiqarishga chiqarishdan oldin

- `JWT_SECRET` — kamida 32 belgili tasodifiy qiymat (aks holda server ishga tushmaydi).
- `.env` fayli repozitoriyga qo'shilmaydi (`.gitignore`), namunasi — `apps/api/.env.example`.
- MySQL foydalanuvchisiga faqat ilova bazasiga huquq bering (`root` emas).
- HTTPS ortida ishlating; `CORS_ORIGIN` ni aniq domen bilan cheklang.
- `npm audit` natijasida yuqori darajali zaiflik bo'lmasligi kerak.
