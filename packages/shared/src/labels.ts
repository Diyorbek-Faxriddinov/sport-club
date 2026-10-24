import type {
  AttendanceStatus,
  AuditAction,
  AuditEntity,
  ClientStatus,
  Gender,
  PaymentMethod,
  PaymentStatus,
} from './types';

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  active: 'Faol',
  upcoming: 'Boshlanmagan',
  expired: 'Tugagan',
  none: 'Abonementsiz',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Naqd',
  card: 'Karta',
  transfer: "O'tkazma",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "To'langan",
  pending: 'Kutilmoqda',
};

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  present: 'Keldi',
  late: 'Kechikdi',
  absent: 'Kelmadi',
};

export const GENDER_LABELS: Record<Gender, string> = {
  male: 'Erkak',
  female: 'Ayol',
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  login: 'Tizimga kirdi',
  create: "Qo'shdi",
  update: 'Tahrirladi',
  delete: "O'chirdi",
  attendance: 'Davomat',
};

export const AUDIT_ENTITY_LABELS: Record<AuditEntity, string> = {
  user: 'Foydalanuvchi',
  client: 'Mijoz',
  membership: 'Abonement',
  payment: "To'lov",
  class: "Mashg'ulot",
  plan: 'Tarif',
  group: 'Guruh',
  session: 'Sessiya',
};

export const WEEKDAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
export const WEEKDAYS_SHORT = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
export const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
export const MONTHS_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
