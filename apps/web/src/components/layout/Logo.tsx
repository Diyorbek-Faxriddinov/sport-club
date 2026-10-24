import { Dumbbell } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Logo({ className, compact, light }: { className?: string; compact?: boolean; light?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative grid size-10 place-items-center rounded-2xl bg-brand-gradient text-white shadow-[0_10px_24px_-10px_rgba(255,77,46,0.9)]">
        <Dumbbell className="size-5 -rotate-45" strokeWidth={2.5} />
        <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-surface bg-volt-400" />
      </div>
      {!compact && (
        <div className="leading-none">
          <div className={cn('font-display text-[15px] font-bold tracking-tight', light && 'text-white')}>
            SPORT<span className="text-brand-500">KLUB</span>
          </div>
          <div className={cn('mt-1 text-[10px] font-semibold tracking-[0.18em] text-subtle uppercase', light && 'text-white/50')}>Boshqaruv tizimi</div>
        </div>
      )}
    </div>
  );
}
