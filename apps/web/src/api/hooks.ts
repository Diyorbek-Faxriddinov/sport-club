import type * as T from '@sportklub/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/store/auth';
import { api } from './index';

/* ───────────── Kalitlar ───────────── */

export const qk = {
  me: ['me'],
  dashboard: ['dashboard'],
  clients: ['clients'],
  client: (id: number) => ['client', id],
  memberships: ['memberships'],
  plans: ['plans'],
  groups: ['groups'],
  classes: ['classes'],
  roster: (id: number) => ['roster', id],
  payments: ['payments'],
  reports: ['reports'],
  users: ['users'],
  coaches: ['coaches'],
  audit: ['audit'],
  portal: ['portal'],
} as const;

/** Har qanday yozuv o'zgarganda yangilanadigan umumiy ko'rinishlar */
const DERIVED: QueryKey[] = [qk.dashboard, qk.reports, qk.portal, qk.audit];

interface MutationOptions<V, R> {
  success?: string | ((result: R, vars: V) => string);
  /** Global xato toastini o'chirish (xatoni komponent o'zi ko'rsatadi) */
  silent?: boolean;
}

function useApiMutation<V, R>(fn: (vars: V) => Promise<R>, invalidate: QueryKey[], opts: MutationOptions<V, R> = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    meta: { silent: opts.silent },
    onSuccess: (result, vars) => {
      for (const key of [...invalidate, ...DERIVED]) void qc.invalidateQueries({ queryKey: key });
      const msg = typeof opts.success === 'function' ? opts.success(result, vars) : opts.success;
      if (msg) toast.success(msg);
    },
  });
}

/* ───────────── Auth ───────────── */

export const useMe = (enabled: boolean) => useQuery({ queryKey: qk.me, queryFn: api.auth.me, enabled, staleTime: 60_000 });

/** Parol almashgach server eski tokenlarni bekor qiladi — joriy seans yangi token bilan davom etadi (Issue #1) */
const changePassword = async (input: T.ChangePasswordInput) => {
  const { token } = await api.auth.changePassword(input);
  useAuth.getState().setToken(token);
};
export const useChangePassword = () =>
  useApiMutation(changePassword, [], { success: "Parol o'zgartirildi. Boshqa qurilmalardagi seanslar yopildi.", silent: true });

/* ───────────── Dashboard ───────────── */

export const useDashboardSummary = () => useQuery({ queryKey: [...qk.dashboard, 'summary'], queryFn: api.dashboard.summary });
export const useCoachDashboard = () => useQuery({ queryKey: [...qk.dashboard, 'coach'], queryFn: api.dashboard.coach });

/* ───────────── Mijozlar ───────────── */

export const useClients = (q: T.ClientQuery, enabled = true) =>
  useQuery({ queryKey: [...qk.clients, q], queryFn: () => api.clients.list(q), placeholderData: keepPreviousData, enabled });

export const useClient = (id: number) => useQuery({ queryKey: qk.client(id), queryFn: () => api.clients.get(id), enabled: id > 0 });

export const useCreateClient = () =>
  useApiMutation(api.clients.create, [qk.clients, qk.groups], { success: (c) => `${c.fullName} qo'shildi`, silent: true });

export const useUpdateClient = () =>
  useApiMutation(({ id, input }: { id: number; input: T.ClientInput }) => api.clients.update(id, input), [qk.clients, ['client'], qk.groups, qk.classes], {
    success: 'Mijoz ma\'lumotlari saqlandi',
    silent: true,
  });

export const useRemoveClient = () => useApiMutation(api.clients.remove, [qk.clients, qk.groups], { success: "Mijoz o'chirildi" });

/* ───────────── Abonementlar ───────────── */

export const useMemberships = (q: T.MembershipQuery) =>
  useQuery({ queryKey: [...qk.memberships, q], queryFn: () => api.memberships.list(q), placeholderData: keepPreviousData });

export const useCreateMembership = () =>
  useApiMutation(api.memberships.create, [qk.memberships, qk.clients, ['client'], qk.payments, qk.plans], {
    success: (m) => `${m.clientName}: «${m.planName}» abonementi rasmiylashtirildi`,
    silent: true,
  });

export const useRemoveMembership = () =>
  useApiMutation(api.memberships.remove, [qk.memberships, qk.clients, ['client'], qk.payments, qk.plans], { success: "Abonement o'chirildi" });

/* ───────────── Katalog ───────────── */

export const usePlans = () => useQuery({ queryKey: qk.plans, queryFn: api.plans.list, staleTime: 60_000 });
export const useGroups = () => useQuery({ queryKey: qk.groups, queryFn: api.groups.list, staleTime: 60_000 });

export const useSavePlan = () =>
  useApiMutation(({ id, input }: { id?: number; input: T.PlanInput }) => (id ? api.plans.update(id, input) : api.plans.create(input)), [qk.plans, qk.memberships], {
    success: (p, v) => (v.id ? `«${p.name}» saqlandi` : `«${p.name}» tarifi qo'shildi`),
    silent: true,
  });
export const useRemovePlan = () => useApiMutation(api.plans.remove, [qk.plans], { success: "Tarif o'chirildi" });

export const useSaveGroup = () =>
  useApiMutation(({ id, input }: { id?: number; input: T.GroupInput }) => (id ? api.groups.update(id, input) : api.groups.create(input)), [qk.groups, qk.clients, qk.classes], {
    success: (g, v) => (v.id ? `«${g.name}» saqlandi` : `«${g.name}» guruhi qo'shildi`),
    silent: true,
  });
export const useRemoveGroup = () => useApiMutation(api.groups.remove, [qk.groups], { success: "Guruh o'chirildi" });

/* ───────────── Jadval va davomat ───────────── */

export const useClasses = (q: T.ClassQuery, enabled = true) =>
  useQuery({ queryKey: [...qk.classes, q], queryFn: () => api.classes.list(q), placeholderData: keepPreviousData, enabled });

export const useSaveClass = () =>
  useApiMutation(
    ({ id, input }: { id?: number; input: T.ClassInput }) => (id ? api.classes.update(id, input).then((c) => [c]) : api.classes.create(input)),
    [qk.classes],
    { success: (r, v) => (v.id ? "Mashg'ulot yangilandi" : r.length > 1 ? `${r.length} ta mashg'ulot jadvalga qo'shildi` : "Mashg'ulot jadvalga qo'shildi"), silent: true },
  );

export const useRemoveClass = () => useApiMutation(api.classes.remove, [qk.classes], { success: "Mashg'ulot o'chirildi" });

export const useRoster = (id: number | null) =>
  useQuery({ queryKey: qk.roster(id ?? 0), queryFn: () => api.classes.roster(id!), enabled: !!id });

export const useSaveAttendance = () => {
  const qc = useQueryClient();
  return useApiMutation(
    async ({ id, input }: { id: number; input: T.AttendanceInput }) => {
      const roster = await api.classes.saveAttendance(id, input);
      qc.setQueryData(qk.roster(id), roster);
      return roster;
    },
    [qk.classes, ['client']],
    { success: 'Davomat saqlandi' },
  );
};

/* ───────────── To'lovlar ───────────── */

export const usePayments = (q: T.PaymentQuery, enabled = true) =>
  useQuery({ queryKey: [...qk.payments, q], queryFn: () => api.payments.list(q), placeholderData: keepPreviousData, enabled });

export const useCreatePayment = () =>
  useApiMutation(api.payments.create, [qk.payments, qk.clients, ['client'], qk.memberships], {
    success: (p) => `${p.clientName}: to'lov qayd etildi`,
    silent: true,
  });

export const useMarkPaid = () =>
  useApiMutation(api.payments.markPaid, [qk.payments, qk.clients, ['client'], qk.memberships], { success: "To'langan deb belgilandi" });

export const useRemovePayment = () =>
  useApiMutation(api.payments.remove, [qk.payments, qk.clients, ['client'], qk.memberships], { success: "To'lov o'chirildi" });

/* ───────────── Hisobot, xodimlar, audit, portal ───────────── */

export const useReports = (range: T.DateRange) =>
  useQuery({ queryKey: [...qk.reports, range], queryFn: () => api.reports.overview(range), placeholderData: keepPreviousData });

export const useUsers = () => useQuery({ queryKey: qk.users, queryFn: api.users.list });
export const useCoaches = (enabled = true) => useQuery({ queryKey: qk.coaches, queryFn: api.users.coaches, staleTime: 60_000, enabled });

export const useSaveUser = () =>
  useApiMutation(
    (v: { id: number; input: T.UserUpdateInput } | { id?: undefined; input: T.UserInput }) =>
      v.id ? api.users.update(v.id, v.input) : api.users.create(v.input as T.UserInput),
    [qk.users, qk.coaches],
    { success: (u, v) => (v.id ? `${u.fullName} saqlandi` : `${u.fullName} uchun akkaunt yaratildi`), silent: true },
  );

export const useAudit = (q: T.AuditQuery) => useQuery({ queryKey: [...qk.audit, q], queryFn: () => api.audit.list(q), placeholderData: keepPreviousData });

export const usePortal = () => useQuery({ queryKey: qk.portal, queryFn: api.portal.me });
