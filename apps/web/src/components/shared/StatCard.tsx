import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Feedback';
import { AnimatedNumber } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';

const tones = {
  brand: { chip: 'bg-brand-500/12 text-brand-500', glow: 'from-brand-500/18' },
  emerald: { chip: 'bg-emerald-500/12 text-emerald-500', glow: 'from-emerald-500/16' },
  indigo: { chip: 'bg-indigo-500/12 text-indigo-500', glow: 'from-indigo-500/16' },
  amber: { chip: 'bg-amber-500/14 text-amber-500', glow: 'from-amber-500/16' },
  sky: { chip: 'bg-sky-500/12 text-sky-500', glow: 'from-sky-500/16' },
  rose: { chip: 'bg-rose-500/12 text-rose-500', glow: 'from-rose-500/16' },
} as const;

interface StatCardProps {
  label: string;
  value: number | undefined;
  format?: (n: number) => string;
  icon: LucideIcon;
  tone?: keyof typeof tones;
  /** Musbat/manfiy o'zgarish va izoh */
  delta?: { value: number; label: string; suffix?: string } | null;
  footer?: ReactNode;
  index?: number;
}

export function StatCard({ label, value, format, icon: Icon, tone = 'brand', delta, footer, index = 0 }: StatCardProps) {
  const t = tones[tone];
  const up = (delta?.value ?? 0) >= 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -3 }}
      className="card group relative overflow-hidden p-5"
    >
      <div className={cn('pointer-events-none absolute -top-16 -right-16 size-40 rounded-full bg-gradient-to-br to-transparent opacity-70 blur-2xl transition-opacity duration-500 group-hover:opacity-100', t.glow)} />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[13px] font-semibold text-muted">{label}</p>
        <div className={cn('grid size-10 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6', t.chip)}>
          <Icon className="size-5" strokeWidth={2.2} />
        </div>
      </div>
      <div className="relative mt-2 font-display text-[26px] leading-tight font-semibold tracking-tight">
        {value === undefined ? <Skeleton className="mt-1 h-8 w-28" /> : <AnimatedNumber value={value} format={format} />}
      </div>
      {(delta || footer) && (
        <div className="relative mt-3 flex items-center gap-2 text-xs">
          {delta && (
            <span className={cn('inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-bold', up ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/12 text-rose-600 dark:text-rose-400')}>
              {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
              {up && delta.value > 0 ? '+' : ''}
              {delta.value}
              {delta.suffix}
            </span>
          )}
          {delta && <span className="text-subtle">{delta.label}</span>}
          {footer}
        </div>
      )}
    </motion.div>
  );
}
