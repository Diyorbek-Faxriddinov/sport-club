# REST API shartnomasi

Frontend shu yo'llarga so'rov yuboradi (`apps/web/src/api/http.ts`). Backend: `apps/api/src/routes/`. Xuddi shu xatti-harakat brauzer ichidagi mock serverda ham bor (`apps/web/src/api/mock/server.ts`).

- **Tiplar:** `packages/shared/src/types.ts`
- **Kirish validatsiyasi:** `packages/shared/src/schemas.ts`
- **Ruxsatlar:** `packages/shared/src/roles.ts`

## Umumiy qoidalar

- Asosiy yo'l: `/api`. Tana: JSON.
- Autentifikatsiya: `Authorization: Bearer <JWT>`. Token muddati — 8 soat.
- Sanalar `YYYY-MM-DD` formatida (mahalliy sana). Vaqt belgilari ISO 8601 formatida.
- Ro'yxatlar sahifalanadi: `?page=1&pageSize=12` → `{ items, total, page, pageSize }`.
- Muvaffaqiyatli `DELETE` → `204`.

### Xatolar

```json
{ "error": "Inson o'qiy oladigan xabar", "issues": [{ "path": ["phone"], "message": "Format: +998 90 123 45 67" }] }
```

| Kod | Qachon |
|---|---|
| 401 | Token yo'q, muddati o'tgan yoki login/parol noto'g'ri |
| 403 | Rolning ruxsati yo'q yoki murabbiy boshqa murabbiyning mashg'ulotiga murojaat qilyapti |
| 404 | Yozuv topilmadi |
| 409 | Biznes qoidasi buzildi: telefon band, abonementlar ustma-ust, o'chirib bo'lmaydi, jadvalda to'qnashuv |
| 422 | Validatsiya xatosi (`issues` bilan) |
| 429 | 5 marta xato kiritilgan, login 15 daqiqaga bloklangan |

Jadvaldagi to'qnashuv uchun javob: `409 { error, conflict: true, conflicts: string[] }`. Mijoz so'rovni `force: true` bilan qayta yuborsa, mashg'ulot to'qnashuvga qaramay saqlanadi.

## Endpointlar

| Metod | Yo'l | Ruxsat | Kirish → Chiqish |
|---|---|---|---|
| POST | `/auth/login` | — | `LoginInput` → `AuthSession` |
| GET | `/auth/me` | kirgan | → `User` |
| POST | `/auth/password` | kirgan | `ChangePasswordInput` → 204 |
| GET | `/dashboard/summary` | `reports.view` | → `DashboardSummary` |
| GET | `/dashboard/coach` | `attendance.mark` | → `CoachDashboard` |
| GET | `/clients` | `clients.view` | `ClientQuery` → `Paginated<Client>` |
| GET | `/clients/:id` | `clients.view` | → `ClientDetail` |
| POST | `/clients` | `clients.manage` | `ClientInput` → `Client` |
| PUT | `/clients/:id` | `clients.manage` | `ClientInput` → `Client` |
| DELETE | `/clients/:id` | `clients.manage` | 409, agar mijozning to'lovi yoki akkaunti bo'lsa |
| GET | `/memberships` | `memberships.view` | `MembershipQuery` → `Paginated<Membership>` |
| POST | `/memberships` | `memberships.manage` | `MembershipInput` → `Membership` (`recordPayment` bo'lsa, to'lov ham yaratiladi) |
| DELETE | `/memberships/:id` | `memberships.manage` | 409, agar to'langan bo'lsa |
| GET | `/plans` | `catalog.view` | → `Plan[]` |
| POST / PUT | `/plans`, `/plans/:id` | `catalog.manage` | `PlanInput` → `Plan` |
| DELETE | `/plans/:id` | `catalog.manage` | 409, agar tarif bo'yicha abonement sotilgan bo'lsa |
| GET | `/groups` | `catalog.view` | → `Group[]` |
| POST / PUT | `/groups`, `/groups/:id` | `catalog.manage` | `GroupInput` → `Group` |
| DELETE | `/groups/:id` | `catalog.manage` | 409, agar guruhda a'zo yoki rejalashtirilgan mashg'ulot bo'lsa |
| GET | `/classes` | `schedule.view` | `ClassQuery` → `ClassSession[]` (murabbiy faqat o'zinikini, mijoz faqat o'z guruhinikini oladi) |
| POST | `/classes` | `schedule.manage` | `ClassInput` → `ClassSession[]` (`repeatWeeks` bo'yicha bir nechta) |
| PUT | `/classes/:id` | `schedule.manage` | `ClassInput` → `ClassSession` |
| DELETE | `/classes/:id` | `schedule.manage` | davomat belgilari ham o'chiriladi |
| GET | `/classes/:id/roster` | `attendance.mark` | → `Roster` |
| PUT | `/classes/:id/attendance` | `attendance.mark` | `AttendanceInput` → `Roster` (`status: null` belgini o'chiradi; kelajakdagi mashg'ulotga → 422) |
| GET | `/payments` | `payments.view` | `PaymentQuery` → `PaymentList` (`totals` bilan) |
| POST | `/payments` | `payments.manage` | `PaymentInput` → `Payment` (kelajak sanasi → 422) |
| PATCH | `/payments/:id/paid` | `payments.manage` | → `Payment` |
| DELETE | `/payments/:id` | `payments.manage` | 204 |
| GET | `/reports/overview` | `reports.view` | `?from&to` → `ReportsOverview` |
| GET | `/users` | `staff.manage` | → `User[]` |
| GET | `/users/coaches` | `staff.view` | → `CoachOption[]` |
| POST | `/users` | `staff.manage` | `UserInput` → `User` |
| PUT | `/users/:id` | `staff.manage` | `UserUpdateInput` → `User` (admin o'z rolini o'zgartira olmaydi va o'z hisobini o'chira olmaydi) |
| GET | `/audit` | `audit.view` | `AuditQuery` → `Paginated<AuditEntry>` |
| GET | `/portal/me` | `portal.view` | → `PortalData` |

## Hisoblanadigan maydonlar

Quyidagi qiymatlar bazada saqlanmaydi, har so'rovda hisoblanadi:

- **Abonement holati:** `bugun < start` → `upcoming`; `bugun > end` → `expired`; aks holda `active`.
- **Mijoz holati:** avval faol abonement, bo'lmasa eng yaqin boshlanadigani, u ham bo'lmasa oxirgisi olinadi. Abonement umuman yo'q bo'lsa → `none`.
- **Qarz** (`debt`) — mijozning `pending` holatdagi to'lovlari yig'indisi.
- **Davomat foizi** — (keldi + kechikdi) / jami belgilar.

## Audit

Har bir yaratish, tahrirlash va o'chirish, har bir kirish hamda davomat saqlash `audit` jadvaliga yoziladi: `user_id, action, entity, entity_id, summary, at`.
