import { animate, motion } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

const EASE = [0.16, 1, 0.3, 1] as const;

export function ProgressBar({ value, color, className, height = 'h-1.5' }: { value: number; color?: string; className?: string; height?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-surface-3', height, className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className={cn('h-full rounded-full', !color && 'bg-brand-gradient')}
        style={color ? { background: color } : undefined}
        initial={{ width: 0 }}
        animate={{ width: `${v}%` }}
        transition={{ duration: 0.9, ease: EASE }}
      />
    </div>
  );
}

interface RingProps {
  /** 0…1 */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
  className?: string;
}

/** Aylana progress — standart rangi brend gradienti */
export function ProgressRing({ value, size = 120, stroke = 10, color, children, className }: RingProps) {
  const id = useId().replace(/:/g, '');
  const r = (size - stroke) / 2;
  const v = Math.max(0.001, Math.min(1, value));
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff7a2f" />
            <stop offset="100%" stopColor="#ff2e63" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-surface-3" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color ?? `url(#ring-${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: v }}
          transition={{ duration: 1.3, ease: EASE, delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Raqamni 0 dan (yoki oldingi qiymatdan) silliq sanab ko'rsatadi */
export function AnimatedNumber({ value, format = (n) => Math.round(n).toString(), className }: { value: number; format?: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  const fmt = useRef(format);
  fmt.current = format;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced()) {
      el.textContent = fmt.current(value);
      prev.current = value;
      return;
    }
    const controls = animate(prev.current, value, {
      duration: 1.1,
      ease: EASE,
      onUpdate: (v) => {
        el.textContent = fmt.current(v);
      },
    });
    prev.current = value;
    return () => controls.stop();
  }, [value]);

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {format(prev.current)}
    </span>
  );
}
