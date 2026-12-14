import type * as T from '@sportklub/shared';

/**
 * Frontend ↔ backend shartnomasi. Mock va HTTP implementatsiyalar aynan shu interfeysni bajaradi,
 * shuning uchun backendga o'tishda UI kodiga tegilmaydi. REST yo'llari: docs/API.md
 */
export interface Api {
  auth: {
    login(input: T.LoginInput): Promise<T.AuthSession>;
    me(): Promise<T.User>;
    /** Boshqa seanslar bekor bo'ladi; joriy seans uchun yangi token qaytadi (Issue #1) */
    changePassword(input: T.ChangePasswordInput): Promise<{ token: string }>;
  };
  dashboard: {
    summary(): Promise<T.DashboardSummary>;
    coach(): Promise<T.CoachDashboard>;
  };
  clients: {
    list(q: T.ClientQuery): Promise<T.Paginated<T.Client>>;
    get(id: T.ID): Promise<T.ClientDetail>;
    create(input: T.ClientInput): Promise<T.Client>;
    update(id: T.ID, input: T.ClientInput): Promise<T.Client>;
    remove(id: T.ID): Promise<void>;
  };
  memberships: {
    list(q: T.MembershipQuery): Promise<T.Paginated<T.Membership>>;
    create(input: T.MembershipInput): Promise<T.Membership>;
    remove(id: T.ID): Promise<void>;
  };
  plans: {
    list(): Promise<T.Plan[]>;
    create(input: T.PlanInput): Promise<T.Plan>;
    update(id: T.ID, input: T.PlanInput): Promise<T.Plan>;
    remove(id: T.ID): Promise<void>;
  };
  groups: {
    list(): Promise<T.Group[]>;
    create(input: T.GroupInput): Promise<T.Group>;
    update(id: T.ID, input: T.GroupInput): Promise<T.Group>;
    remove(id: T.ID): Promise<void>;
  };
  classes: {
    list(q: T.ClassQuery): Promise<T.ClassSession[]>;
    /** repeatWeeks > 0 bo'lsa bir nechta mashg'ulot yaratiladi */
    create(input: T.ClassInput): Promise<T.ClassSession[]>;
    update(id: T.ID, input: T.ClassInput): Promise<T.ClassSession>;
    remove(id: T.ID): Promise<void>;
    roster(id: T.ID): Promise<T.Roster>;
    saveAttendance(id: T.ID, input: T.AttendanceInput): Promise<T.Roster>;
  };
  payments: {
    list(q: T.PaymentQuery): Promise<T.PaymentList>;
    create(input: T.PaymentInput): Promise<T.Payment>;
    markPaid(id: T.ID): Promise<T.Payment>;
    remove(id: T.ID): Promise<void>;
  };
  reports: {
    overview(range: T.DateRange): Promise<T.ReportsOverview>;
  };
  users: {
    list(): Promise<T.User[]>;
    coaches(): Promise<T.CoachOption[]>;
    create(input: T.UserInput): Promise<T.User>;
    update(id: T.ID, input: T.UserUpdateInput): Promise<T.User>;
  };
  audit: {
    list(q: T.AuditQuery): Promise<T.Paginated<T.AuditEntry>>;
  };
  portal: {
    me(): Promise<T.PortalData>;
  };
}

export interface ApiOptions {
  getToken: () => string | null;
  onUnauthorized: () => void;
}
