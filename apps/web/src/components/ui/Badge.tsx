import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const badgeTones = {
  neutral: 'bg-surface-3 text-muted',
  brand: 'bg-brand-500/12 text-brand-600 dark:text-brand-400',
  success: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
  warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  danger: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
  info: 'bg-sky-500/12 text-sky-700 dark:text-sky-400',
  violet: 'bg-violet-500/12 text-violet-700 dark:text-violet-400',
} as const;

export type BadgeTone = keyof typeof badgeTones;

interface BadgeProps {
  tone?: BadgeTone;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', dot, pulse, className, children }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', badgeTones[tone], className)}>
      {dot && (
        <span className="relative flex size-1.5">
          {pulse && <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60" />}
          <span className="relative size-1.5 rounded-full bg-current" />
        </span>
      )}
      {children}
    </span>
  );
}

/** Rangli nuqta + nom (guruh, tarif) */
export function ColorTag({ color, children, className }: { color: string | null; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink/85', className)}>
      <span className="size-2 rounded-full" style={{ background: color ?? '#94a3b8' }} />
      {children}
    </span>
  );
}
