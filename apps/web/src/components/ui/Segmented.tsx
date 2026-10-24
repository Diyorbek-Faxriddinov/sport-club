import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface SegmentOption<V extends string> {
  value: V;
  label: ReactNode;
  count?: number;
  icon?: LucideIcon;
}

interface SegmentedProps<V extends string> {
  value: V;
  onChange: (v: V) => void;
  options: SegmentOption<V>[];
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
  'aria-label'?: string;
}

/** Animatsiyali "pill" tanlagich */
export function Segmented<V extends string>({ value, onChange, options, size = 'md', fullWidth, className, ...rest }: SegmentedProps<V>) {
  const id = useId();
  return (
    <div
      role="tablist"
      aria-label={rest['aria-label']}
      className={cn('no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-line bg-surface-2 p-1', fullWidth && 'flex w-full', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex shrink-0 items-center justify-center rounded-lg px-3 font-semibold transition-colors',
              size === 'sm' ? 'h-7 text-xs' : 'h-8 text-[13px]',
              active ? 'text-ink' : 'text-muted hover:text-ink',
              fullWidth && 'flex-1',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-lg bg-surface shadow-[0_1px_3px_rgba(16,24,40,0.12)] ring-1 ring-line dark:bg-surface-3"
                transition={{ type: 'spring', bounce: 0.18, duration: 0.45 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {o.icon && <o.icon className="size-3.5" />}
              {o.label}
              {o.count !== undefined && (
                <span className={cn('rounded-md px-1.5 text-[11px] tabular-nums', active ? 'bg-brand-500/12 text-brand-600 dark:text-brand-400' : 'bg-surface-3 text-subtle')}>
                  {o.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Pastki chiziqli tablar */
export function Tabs<V extends string>({ value, onChange, options, className }: Omit<SegmentedProps<V>, 'size' | 'fullWidth'>) {
  const id = useId();
  return (
    <div role="tablist" className={cn('no-scrollbar flex gap-1 overflow-x-auto border-b border-line', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn('relative flex shrink-0 items-center gap-2 px-3 pt-2 pb-3 text-sm font-semibold transition-colors', active ? 'text-ink' : 'text-muted hover:text-ink')}
          >
            {o.icon && <o.icon className="size-4" />}
            {o.label}
            {o.count !== undefined && <span className="rounded-md bg-surface-3 px-1.5 text-[11px] text-subtle tabular-nums">{o.count}</span>}
            {active && <motion.span layoutId={`tab-${id}`} className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-gradient" transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }} />}
          </button>
        );
      })}
    </div>
  );
}
