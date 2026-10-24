import type { ClassSession } from '@sportklub/shared';
import { timeToMinutes, todayISO } from '@sportklub/shared';
import { MapPin, UserRound, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';

export type ClassPhase = 'past' | 'live' | 'upcoming';

export function classPhase(c: ClassSession): ClassPhase {
  const today = todayISO();
  if (c.date < today) return 'past';
  if (c.date > today) return 'upcoming';
  const now = new Date();
  const min = now.getHours() * 60 + now.getMinutes();
  if (min >= timeToMinutes(c.endTime)) return 'past';
  if (min >= timeToMinutes(c.startTime)) return 'live';
  return 'upcoming';
}

export function PhaseBadge({ c }: { c: ClassSession }) {
  const p = classPhase(c);
  if (p === 'live')
    return (
      <Badge tone="brand" dot pulse>
        Hozir
      </Badge>
    );
  if (p === 'past') return <Badge tone="neutral">Tugagan</Badge>;
  return <Badge tone="info">Kutilmoqda</Badge>;
}

/** Jadval elementi: vaqt, rangli chiziq, ma'lumot */
export function ClassItem({ c, showDate, action, className }: { c: ClassSession; showDate?: boolean; action?: ReactNode; className?: string }) {
  const phase = classPhase(c);
  return (
    <div className={cn('group flex items-center gap-4 rounded-2xl border border-transparent p-3 transition-colors hover:border-line hover:bg-surface-2', phase === 'live' && 'border-brand-500/30 bg-brand-500/5', className)}>
      <div className="w-14 shrink-0 text-center">
        {showDate && <div className="text-[11px] font-bold text-subtle uppercase">{formatDate(c.date, false)}</div>}
        <div className="font-display text-[15px] font-semibold tabular-nums">{c.startTime}</div>
        <div className="text-xs text-subtle tabular-nums">{c.endTime}</div>
      </div>
      <span className="h-12 w-1 shrink-0 rounded-full" style={{ background: c.groupColor ?? '#94a3b8' }} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-bold">{c.title}</span>
          {!showDate && <PhaseBadge c={c} />}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
          {c.groupName && <span className="font-semibold">{c.groupName}</span>}
          <span className="inline-flex items-center gap-1">
            <UserRound className="size-3" />
            {c.coachName}
          </span>
          {c.room && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {c.room}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Users className="size-3" />
            {phase === 'past' && c.markedCount ? `${c.presentCount}/${c.rosterSize}` : c.rosterSize}
          </span>
        </div>
      </div>
      {action}
    </div>
  );
}
