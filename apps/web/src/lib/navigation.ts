import type { Permission, Role } from '@sportklub/shared';
import { can } from '@sportklub/shared';
import {
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  History,
  IdCard,
  Layers,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** null — barcha kirgan foydalanuvchilar */
  permission: Permission | null;
  section: string;
  keywords?: string;
}

export const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Bosh sahifa', icon: LayoutDashboard, permission: 'dashboard.view', section: 'Asosiy', keywords: 'dashboard panel' },
  { to: '/portal', label: 'Mening sahifam', icon: UserRound, permission: 'portal.view', section: 'Asosiy', keywords: 'abonement profil' },
  { to: '/clients', label: 'Mijozlar', icon: Users, permission: 'clients.view', section: 'Asosiy', keywords: "a'zolar clients" },
  { to: '/memberships', label: 'Abonementlar', icon: IdCard, permission: 'memberships.view', section: 'Asosiy', keywords: 'obuna membership' },
  { to: '/schedule', label: 'Jadval', icon: CalendarDays, permission: 'schedule.view', section: "Mashg'ulotlar", keywords: 'raspisaniye kalendar' },
  { to: '/attendance', label: 'Davomat', icon: ClipboardCheck, permission: 'attendance.mark', section: "Mashg'ulotlar", keywords: 'yo‘qlama' },
  { to: '/payments', label: "To'lovlar", icon: Wallet, permission: 'payments.view', section: 'Moliya', keywords: 'kassa pul' },
  { to: '/reports', label: 'Hisobotlar', icon: ChartColumn, permission: 'reports.view', section: 'Moliya', keywords: 'statistika analitika' },
  { to: '/catalog', label: 'Tariflar va guruhlar', icon: Layers, permission: 'catalog.manage', section: 'Boshqaruv', keywords: 'narx tarif guruh' },
  { to: '/staff', label: 'Xodimlar', icon: ShieldCheck, permission: 'staff.manage', section: 'Boshqaruv', keywords: 'foydalanuvchi murabbiy rol' },
  { to: '/audit', label: 'Audit jurnali', icon: History, permission: 'audit.view', section: 'Boshqaruv', keywords: 'tarix log' },
  { to: '/settings', label: 'Sozlamalar', icon: Settings, permission: null, section: 'Shaxsiy', keywords: 'profil parol mavzu' },
];

export function navFor(role: Role): NavItem[] {
  return NAV.filter((n) => n.permission === null || can(role, n.permission));
}

export function homePath(role: Role): string {
  return role === 'client' ? '/portal' : '/dashboard';
}
