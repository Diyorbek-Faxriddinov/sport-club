import type { AttendanceStatus, ClientStatus, PaymentMethod, PaymentStatus, Role } from '@sportklub/shared';
import { ATTENDANCE_LABELS, CLIENT_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, ROLE_LABELS } from '@sportklub/shared';
import { ArrowRightLeft, Banknote, CreditCard } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';

const clientTone: Record<ClientStatus, BadgeTone> = { active: 'success', upcoming: 'info', expired: 'danger', none: 'neutral' };
const attendanceTone: Record<AttendanceStatus, BadgeTone> = { present: 'success', late: 'warning', absent: 'danger' };
const roleTone: Record<Role, BadgeTone> = { admin: 'brand', coach: 'violet', owner: 'info', accountant: 'warning', client: 'neutral' };

export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  return (
    <Badge tone={clientTone[status]} dot pulse={status === 'active'}>
      {CLIENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge tone={status === 'paid' ? 'success' : 'warning'} dot>
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  return <Badge tone={attendanceTone[status]}>{ATTENDANCE_LABELS[status]}</Badge>;
}

export function RoleBadge({ role }: { role: Role }) {
  return <Badge tone={roleTone[role]}>{ROLE_LABELS[role]}</Badge>;
}

export const METHOD_ICONS = { cash: Banknote, card: CreditCard, transfer: ArrowRightLeft } as const;

export function PaymentMethodLabel({ method }: { method: PaymentMethod }) {
  const Icon = METHOD_ICONS[method];
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
      <Icon className="size-4" />
      {PAYMENT_METHOD_LABELS[method]}
    </span>
  );
}
