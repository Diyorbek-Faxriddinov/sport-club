# Sport Klub

Abonement, mashg'ulot jadvali va davomatni boshqarish tizimi (Node.js + Express + MySQL).

## Ishga tushirish
1. MySQL 8+ o'rnating va bazani yarating: `mysql -u root -p < schema.sql`
2. `npm install`
3. Kerak bo'lsa sozlang: `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`, `JWT_SECRET`, `PORT` (standart: localhost, root, bo'sh parol, sportklub, 3000).
4. `npm start` va brauzerda http://localhost:3000 ni oching.

Birinchi ishga tushishda demo ma'lumotlar yaratiladi.

| Rol | Login | Parol |
|---|---|---|
| Administrator | admin | admin123 |
| Murabbiy | murabbiy | murabbiy123 |
| Klub egasi | egasi | egasi123 |
| Buxgalter | buxgalter | buxgalter123 |
| Mijoz | mijoz | mijoz123 |

Ishlab chiqarishda parollar va `JWT_SECRET` ni almashtiring.

## Talablar bilan moslik
- FR-01–08: mijoz, qidiruv, tahrirlash (API), abonement (sana tekshiruvi), faol/tugagan/boshlanmagan holati, to'lov va tarix
- FR-09–13: jadval, vaqt tekshiruvi, murabbiy to'qnashuvi (ogohlantirish + tasdiq), murabbiy faqat o'z mashg'ulotlarini ko'radi
- FR-14–16: davomat (takroriy yozuv yo'q), davomat hisoboti
- FR-17–18: abonement hisoboti, to'lovlarni davr bo'yicha filtrlash
- FR-19–21, 25, NFR-07: rollar, ruxsatlar server tomonida, 5 xato urinishdan keyin 15 daqiqa blok, chiqish
- FR-22: `audit` jadvali; FR-23–24: mijoz roli

## Kiritilmagan
Onlayn to'lov, turniket, mobil ilova, bir nechta filial, abonementni muzlatish, foydalanuvchilarni boshqarish ekrani (API bor: `POST /api/users`, admin uchun).
