import { z } from 'zod';
import { todayISO } from './dates';
import { passwordIssue } from './password';
import { ROLES } from './roles';

/**
 * Kiruvchi ma'lumotlar uchun sxemalar. Frontend formalarni, backend esa so'rov tanasini
 * aynan shu sxemalar bilan tekshiradi — xato matnlari ikkala tomonda bir xil bo'ladi.
 */

export const PAYMENT_METHODS = ['cash', 'card', 'transfer'] as const;
export const PAYMENT_STATUSES = ['paid', 'pending'] as const;
export const ATTENDANCE_STATUSES = ['present', 'late', 'absent'] as const;
export const GENDERS = ['male', 'female'] as const;

/** +998 90 123 45 67 ko'rinishiga keltiradi; noto'g'ri raqam uchun null. */
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  const n = digits.length === 9 ? `998${digits}` : digits;
  if (n.length !== 12 || !n.startsWith('998')) return null;
  return `+${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8, 10)} ${n.slice(10)}`;
}

const emptyToNull = (v: unknown) => (v === '' || v === undefined || v === null ? null : v);

const required = (message: string) => z.string().trim().min(1, message);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Sanani tanlang');
const time = z.string().regex(/^\d{2}:\d{2}$/, 'Vaqtni kiriting');
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Rangni tanlang');
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Ko'pi bilan ${max} belgi`)
    .nullish()
    .transform((v) => (v ? v : null));
const requiredId = (message: string) => z.coerce.number({ error: message }).int().positive(message);
const optionalId = z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable());
const optionalInt = (min: number, max: number) =>
  z.preprocess(emptyToNull, z.coerce.number({ error: 'Butun son kiriting' }).int('Butun son kiriting').min(min).max(max).nullable());

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Telefon raqamini kiriting')
  .transform((v, ctx) => {
    const phone = normalizePhone(v);
    if (!phone) {
      ctx.addIssue({ code: 'custom', message: 'Format: +998 90 123 45 67' });
      return z.NEVER;
    }
    return phone;
  });

const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,30}$/, '3–30 belgi: lotin harflari, raqam, _ yoki .');
// 4-topshiriq: avval «6–100 belgi» edi — qisqa, raqamsiz va bcrypt qirqadigan parollar qabul qilinardi (P-01…P-12)
const password = z.string().superRefine((p, ctx) => {
  const issue = passwordIssue(p);
  if (issue) ctx.addIssue({ code: 'custom', message: issue });
});
const fullName = required('Ism familiyani kiriting').min(3, 'Kamida 3 belgi').max(100, "Ko'pi bilan 100 belgi");

/* ───────────── Auth ───────────── */

export const loginSchema = z.object({
  username: required('Loginni kiriting'),
  password: z.string().min(1, 'Parolni kiriting'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Joriy parolni kiriting'),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: 'Parollar mos emas', path: ['confirmPassword'] });

/* ───────────── Mijoz ───────────── */

export const clientInputSchema = z.object({
  fullName,
  phone: phoneSchema,
  gender: z.preprocess(emptyToNull, z.enum(GENDERS).nullable()),
  // 3-topshiriq, TC-09: avval kelajakdagi sana ham qabul qilinardi (nuqson)
  birthDate: z.preprocess(
    emptyToNull,
    isoDate.refine((d) => d >= '1900-01-01' && d <= todayISO(), "Tug'ilgan sana noto'g'ri: kelajakdagi yoki 1900-yildan oldingi sana bo'lmasin").nullable(),
  ),
  groupId: optionalId,
  note: optionalText(500),
});

/* ───────────── Abonement ───────────── */

export const membershipInputSchema = z
  .object({
    clientId: requiredId('Mijozni tanlang'),
    planId: requiredId('Tarifni tanlang'),
    startDate: isoDate,
    endDate: isoDate,
    price: z.coerce.number({ error: 'Narxni kiriting' }).min(0, 'Manfiy bo\'lishi mumkin emas').max(1e10),
    recordPayment: z.boolean().default(false),
    paymentMethod: z.enum(PAYMENT_METHODS).default('cash'),
  })
  .refine((v) => v.endDate >= v.startDate, {
    message: "Tugash sanasi boshlanishdan oldin bo'lishi mumkin emas",
    path: ['endDate'],
  });

/* ───────────── To'lov ───────────── */

export const paymentInputSchema = z.object({
  clientId: requiredId('Mijozni tanlang'),
  membershipId: optionalId,
  amount: z.coerce.number({ error: 'Summani kiriting' }).positive("Summa 0 dan katta bo'lsin").max(1e10),
  method: z.enum(PAYMENT_METHODS),
  status: z.enum(PAYMENT_STATUSES),
  paidOn: isoDate,
  note: optionalText(300),
});

/* ───────────── Mashg'ulot ───────────── */

export const classInputSchema = z
  .object({
    title: required('Nomini kiriting').max(100),
    date: isoDate,
    startTime: time,
    endTime: time,
    groupId: optionalId,
    coachId: requiredId('Murabbiyni tanlang'),
    room: optionalText(50),
    capacity: optionalInt(1, 500),
    repeatWeeks: z.coerce.number().int().min(0).max(12, "Ko'pi bilan 12 hafta").default(0),
    force: z.boolean().optional(),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: "Tugash vaqti boshlanishdan keyin bo'lsin",
    path: ['endTime'],
  });

export const attendanceInputSchema = z.object({
  records: z
    .array(
      z.object({
        clientId: z.coerce.number().int().positive(),
        status: z.enum(ATTENDANCE_STATUSES).nullable(),
      }),
    )
    .max(500),
});

/* ───────────── Katalog ───────────── */

export const planInputSchema = z.object({
  name: required('Nomini kiriting').max(50),
  description: optionalText(200),
  durationDays: z.coerce.number({ error: 'Kunlar sonini kiriting' }).int().min(1, 'Kamida 1 kun').max(730, "Ko'pi bilan 730 kun"),
  price: z.coerce.number({ error: 'Narxni kiriting' }).min(0, "Manfiy bo'lishi mumkin emas").max(1e10),
  visitLimit: optionalInt(1, 1000),
  color: hexColor,
  isActive: z.boolean().default(true),
});

export const groupInputSchema = z.object({
  name: required('Nomini kiriting').max(50),
  description: optionalText(200),
  color: hexColor,
  coachId: optionalId,
});

/* ───────────── Xodimlar ───────────── */

const clientRoleNeedsClient = (v: { role: string; clientId: number | null }) => v.role !== 'client' || v.clientId !== null;
const clientRoleMessage = { message: 'Mijoz roli uchun mijozni tanlang', path: ['clientId'] };

export const userInputSchema = z
  .object({
    username,
    fullName,
    role: z.enum(ROLES),
    phone: z.preprocess(emptyToNull, phoneSchema.nullable()),
    clientId: optionalId,
    password,
  })
  .refine(clientRoleNeedsClient, clientRoleMessage);

export const userUpdateSchema = z
  .object({
    fullName,
    role: z.enum(ROLES),
    phone: z.preprocess(emptyToNull, phoneSchema.nullable()),
    clientId: optionalId,
    isActive: z.boolean(),
    password: z.preprocess(emptyToNull, password.nullable()),
  })
  .refine(clientRoleNeedsClient, clientRoleMessage);

export type LoginInput = z.output<typeof loginSchema>;
export type ChangePasswordInput = z.output<typeof changePasswordSchema>;
export type ClientInput = z.output<typeof clientInputSchema>;
export type MembershipInput = z.output<typeof membershipInputSchema>;
export type PaymentInput = z.output<typeof paymentInputSchema>;
export type ClassInput = z.output<typeof classInputSchema>;
export type AttendanceInput = z.output<typeof attendanceInputSchema>;
export type PlanInput = z.output<typeof planInputSchema>;
export type GroupInput = z.output<typeof groupInputSchema>;
export type UserInput = z.output<typeof userInputSchema>;
export type UserUpdateInput = z.output<typeof userUpdateSchema>;
