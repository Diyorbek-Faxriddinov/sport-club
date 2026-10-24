import type { MembershipBrief } from '@sportklub/shared';
import { ProgressBar } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';

/** Abonement nomi + qolgan kunlar chizig'i */
export function MembershipMeter({ m, className }: { m: MembershipBrief | null; className?: string }) {
  if (!m) return <span className="text-[13px] text-subtle">—</span>;
  const pctLeft = m.status === 'active' ? (m.daysLeft / m.totalDays) * 100 : m.status === 'upcoming' ? 100 : 0;
  const urgent = m.status === 'active' && m.daysLeft <= 5;
  return (
    <div className={cn('min-w-36', className)}>
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="truncate font-semibold">{m.planName}</span>
        <span className={cn('shrink-0 text-xs font-semibold tabular-nums', urgent ? 'text-rose-500' : 'text-subtle')}>
          {m.status === 'active' ? `${m.daysLeft} kun` : m.status === 'upcoming' ? formatDate(m.startDate, false) : formatDate(m.endDate, false)}
        </span>
      </div>
      <ProgressBar value={pctLeft} color={urgent ? '#f43f5e' : m.status === 'expired' ? '#94a3b8' : m.planColor} className="mt-1.5" />
    </div>
  );
}
