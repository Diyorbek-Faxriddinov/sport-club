import type { ISODate, ISODateTime } from '../dates';
import type { Role } from '../roles';
import type { AttendanceStatus, AuditAction, AuditEntity, Gender, ID, PaymentMethod, PaymentStatus } from '../types';

/*
 * Jadval qatorlari — MySQL sxemasining (apps/api/src/db/schema.ts) aynan nusxasi.
 * Hosila maydonlar (status, daysLeft, …) bu yerda saqlanmaydi.
 */

export interface UserRow {
  id: ID;
  username: string;
  /** Demo uchun ochiq parol: mock uni to'g'ridan-to'g'ri, backend esa bcrypt bilan saqlaydi */
  password: string;
  fullName: string;
  role: Role;
  phone: string | null;
  clientId: ID | null;
  isActive: boolean;
  createdAt: ISODateTime;
  lastLoginAt: ISODateTime | null;
}

export interface ClientRow {
  id: ID;
  fullName: string;
  phone: string;
  gender: Gender | null;
  birthDate: ISODate | null;
  groupId: ID | null;
  note: string | null;
  createdAt: ISODateTime;
}

export interface GroupRow {
  id: ID;
  name: string;
  description: string | null;
  color: string;
  coachId: ID | null;
  createdAt: ISODateTime;
}

export interface PlanRow {
  id: ID;
  name: string;
  description: string | null;
  durationDays: number;
  price: number;
  visitLimit: number | null;
  color: string;
  isActive: boolean;
}

export interface MembershipRow {
  id: ID;
  clientId: ID;
  planId: ID;
  startDate: ISODate;
  endDate: ISODate;
  price: number;
  createdAt: ISODateTime;
}

export interface PaymentRow {
  id: ID;
  clientId: ID;
  membershipId: ID | null;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  paidOn: ISODate;
  note: string | null;
  createdById: ID | null;
  createdAt: ISODateTime;
}

export interface ClassRow {
  id: ID;
  title: string;
  date: ISODate;
  startTime: string;
  endTime: string;
  groupId: ID | null;
  coachId: ID;
  room: string | null;
  capacity: number | null;
}

export interface AttendanceRow {
  id: ID;
  classId: ID;
  clientId: ID;
  status: AttendanceStatus;
  markedById: ID | null;
  markedAt: ISODateTime;
}

export interface AuditRow {
  id: ID;
  userId: ID | null;
  action: AuditAction;
  entity: AuditEntity;
  entityId: ID | null;
  summary: string;
  at: ISODateTime;
}

/** Demo ma'lumotlar to'plami — mock ham, backend seed ham shundan foydalanadi */
export interface DemoData {
  users: UserRow[];
  clients: ClientRow[];
  groups: GroupRow[];
  plans: PlanRow[];
  memberships: MembershipRow[];
  payments: PaymentRow[];
  classes: ClassRow[];
  attendance: AttendanceRow[];
  audit: AuditRow[];
}
