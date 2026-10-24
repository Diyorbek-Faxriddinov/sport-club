export const ROLES = ['admin', 'coach', 'owner', 'accountant', 'client'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  coach: 'Murabbiy',
  owner: 'Klub egasi',
  accountant: 'Buxgalter',
  client: 'Mijoz',
};

/**
 * Ruxsatlar matritsasi — yagona manba.
 * Frontend menyu va tugmalarni, backend esa har bir endpointni shu jadval bo'yicha tekshiradi.
 */
export const PERMISSIONS = {
  'dashboard.view': ['admin', 'coach', 'owner', 'accountant'],
  'clients.view': ['admin', 'owner', 'accountant'],
  'clients.manage': ['admin'],
  'memberships.view': ['admin', 'owner', 'accountant'],
  'memberships.manage': ['admin'],
  'catalog.view': ['admin', 'coach', 'owner', 'accountant'],
  'catalog.manage': ['admin'],
  'schedule.view': ['admin', 'coach', 'owner', 'client'],
  'schedule.manage': ['admin'],
  'attendance.mark': ['admin', 'coach'],
  'payments.view': ['admin', 'owner', 'accountant'],
  'payments.manage': ['admin', 'accountant'],
  'reports.view': ['admin', 'owner', 'accountant'],
  'staff.view': ['admin', 'coach', 'owner', 'accountant'],
  'staff.manage': ['admin'],
  'audit.view': ['admin', 'owner'],
  'portal.view': ['client'],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, permission: Permission): boolean {
  return !!role && (PERMISSIONS[permission] as readonly Role[]).includes(role);
}
