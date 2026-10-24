import type { ISODate, ISODateTime } from './dates';
import type { Role } from './roles';

export type ID = number;

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DateRange {
  from?: ISODate;
  to?: ISODate;
}

/* ───────────── Foydalanuvchilar ───────────── */

export interface User {
  id: ID;
  username: string;
  fullName: string;
  role: Role;
  phone: string | null;
  clientId: ID | null;
  isActive: boolean;
  createdAt: ISODateTime;
  lastLoginAt: ISODateTime | null;
}

export interface AuthSession {
  token: string;
  user: User;
}

export interface CoachOption {
  id: ID;
  fullName: string;
}

/* ───────────── Katalog ───────────── */

export interface Group {
  id: ID;
  name: string;
  description: string | null;
  color: string;
  coachId: ID | null;
  coachName: string | null;
  clientCount: number;
  createdAt: ISODateTime;
}

export interface Plan {
  id: ID;
  name: string;
  description: string | null;
  durationDays: number;
  price: number;
  /** null — cheksiz tashrif */
  visitLimit: number | null;
  color: string;
  isActive: boolean;
  soldCount: number;
  activeCount: number;
}

/* ───────────── Mijozlar va abonementlar ───────────── */

export type MembershipStatus = 'active' | 'upcoming' | 'expired';
export type ClientStatus = MembershipStatus | 'none';
export type Gender = 'male' | 'female';

export interface Membership {
  id: ID;
  clientId: ID;
  clientName: string;
  planId: ID;
  planName: string;
  planColor: string;
  startDate: ISODate;
  endDate: ISODate;
  price: number;
  paidAmount: number;
  status: MembershipStatus;
  daysLeft: number;
  totalDays: number;
  visitLimit: number | null;
  visitsUsed: number;
  createdAt: ISODateTime;
}

export type MembershipBrief = Pick<Membership, 'id' | 'planName' | 'planColor' | 'startDate' | 'endDate' | 'daysLeft' | 'totalDays' | 'status'>;

export interface Client {
  id: ID;
  fullName: string;
  phone: string;
  gender: Gender | null;
  birthDate: ISODate | null;
  groupId: ID | null;
  groupName: string | null;
  groupColor: string | null;
  note: string | null;
  createdAt: ISODateTime;
  status: ClientStatus;
  currentMembership: MembershipBrief | null;
  /** Kutilayotgan (to'lanmagan) to'lovlar yig'indisi */
  debt: number;
}

export interface ClientDetail extends Client {
  memberships: Membership[];
  payments: Payment[];
  attendance: AttendanceRecord[];
  stats: {
    visits30d: number;
    attendanceRate: number;
    totalPaid: number;
  };
}

/* ───────────── To'lovlar ───────────── */

export type PaymentMethod = 'cash' | 'card' | 'transfer';
export type PaymentStatus = 'paid' | 'pending';

export interface Payment {
  id: ID;
  clientId: ID;
  clientName: string;
  membershipId: ID | null;
  planName: string | null;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  paidOn: ISODate;
  note: string | null;
  createdById: ID | null;
  createdByName: string | null;
  createdAt: ISODateTime;
}

export interface PaymentList extends Paginated<Payment> {
  totals: { paid: number; pending: number; count: number };
}

/* ───────────── Jadval va davomat ───────────── */

export interface ClassSession {
  id: ID;
  title: string;
  date: ISODate;
  startTime: string;
  endTime: string;
  groupId: ID | null;
  groupName: string | null;
  groupColor: string | null;
  coachId: ID;
  coachName: string;
  room: string | null;
  capacity: number | null;
  rosterSize: number;
  markedCount: number;
  presentCount: number;
}

export type AttendanceStatus = 'present' | 'late' | 'absent';

export interface RosterEntry {
  clientId: ID;
  fullName: string;
  phone: string;
  status: AttendanceStatus | null;
  membershipStatus: ClientStatus;
}

export interface Roster {
  session: ClassSession;
  entries: RosterEntry[];
  editable: boolean;
}

export interface AttendanceRecord {
  id: ID;
  classId: ID;
  classTitle: string;
  date: ISODate;
  startTime: string;
  clientId: ID;
  clientName: string;
  status: AttendanceStatus;
  markedByName: string | null;
  markedAt: ISODateTime;
}

/* ───────────── Audit ───────────── */

export type AuditAction = 'login' | 'create' | 'update' | 'delete' | 'attendance';
export type AuditEntity = 'user' | 'client' | 'membership' | 'payment' | 'class' | 'plan' | 'group' | 'session';

export interface AuditEntry {
  id: ID;
  userId: ID | null;
  userName: string;
  userRole: Role | null;
  action: AuditAction;
  entity: AuditEntity;
  entityId: ID | null;
  summary: string;
  at: ISODateTime;
}

/* ───────────── Dashboard va hisobotlar ───────────── */

export interface MonthAmount {
  month: string; // YYYY-MM
  paid: number;
  pending: number;
}

export interface DashboardSummary {
  kpis: {
    activeMembers: number;
    activeMembersDelta: number;
    revenueMonth: number;
    revenueMonthDeltaPct: number | null;
    newClientsMonth: number;
    newClientsDelta: number;
    attendanceRate30d: number;
    pendingAmount: number;
    pendingCount: number;
  };
  revenueTrend: MonthAmount[];
  statusBreakdown: { status: ClientStatus; count: number }[];
  todayClasses: ClassSession[];
  expiringSoon: Membership[];
  recentPayments: Payment[];
}

export interface CoachDashboard {
  todayClasses: ClassSession[];
  upcomingClasses: ClassSession[];
  unmarkedClasses: ClassSession[];
  weekClassCount: number;
  groups: Group[];
  attendanceRate30d: number;
  attendanceTrend: { date: ISODate; title: string; rate: number }[];
}

export interface ReportsOverview {
  range: { from: ISODate; to: ISODate };
  revenue: {
    total: number;
    pending: number;
    count: number;
    averageCheck: number;
    byMonth: MonthAmount[];
    byMethod: { method: PaymentMethod; amount: number; count: number }[];
    byPlan: { planName: string; color: string; amount: number; count: number }[];
  };
  clients: {
    total: number;
    newInRange: number;
    byMonth: { month: string; count: number }[];
    statusBreakdown: { status: ClientStatus; count: number }[];
  };
  memberships: { soldInRange: number };
  attendance: {
    rate: number;
    totalMarks: number;
    byGroup: { groupName: string; color: string; rate: number; present: number; total: number }[];
    byWeekday: { weekday: number; present: number; late: number; absent: number }[];
    topClients: { clientId: ID; clientName: string; visits: number }[];
  };
}

export interface PortalData {
  client: Client;
  membership: Membership | null;
  memberships: Membership[];
  upcomingClasses: ClassSession[];
  attendance: AttendanceRecord[];
  payments: Payment[];
  stats: { visits30d: number; attendanceRate: number; streakWeeks: number };
}

/* ───────────── So'rov parametrlari ───────────── */

export interface PageQuery {
  page?: number;
  pageSize?: number;
}

export interface ClientQuery extends PageQuery {
  search?: string;
  status?: ClientStatus;
  groupId?: ID;
  sort?: 'name' | 'recent';
}

export interface MembershipQuery extends PageQuery {
  search?: string;
  status?: MembershipStatus;
  planId?: ID;
}

export interface PaymentQuery extends PageQuery, DateRange {
  search?: string;
  status?: PaymentStatus;
  method?: PaymentMethod;
  clientId?: ID;
}

export interface ClassQuery {
  from: ISODate;
  to: ISODate;
  groupId?: ID;
  coachId?: ID;
}

export interface AuditQuery extends PageQuery {
  search?: string;
  entity?: AuditEntity;
  action?: AuditAction;
}

/** 409 javobida qaytadigan to'qnashuv ma'lumoti */
export interface ConflictPayload {
  conflict: true;
  conflicts: string[];
}
