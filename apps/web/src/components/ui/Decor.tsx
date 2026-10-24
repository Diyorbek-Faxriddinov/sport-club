import { motion } from 'motion/react';
import { cn } from '@/lib/cn';

const EASE = [0.16, 1, 0.3, 1] as const;

/** Chapdan o'ngga oqadigan silliq "harakat chiziqlari" */
const WAVES = [
  'M-40 112 C 90 30, 230 190, 370 92 S 560 8, 660 62',
  'M-40 138 C 110 58, 250 214, 390 116 S 575 36, 660 92',
  'M-40 164 C 130 86, 270 236, 410 140 S 590 66, 660 122',
  'M-40 190 C 150 114, 290 256, 430 166 S 605 98, 660 152',
  'M-40 86 C 70 4, 210 164, 350 68 S 545 -20, 660 32',
];

interface WaveLinesProps {
  className?: string;
  /** Chiziqlar soni (1–5) */
  count?: number;
  strokeWidth?: number;
  delay?: number;
}

/** Banner va kartalar uchun animatsiyali to'lqin chiziqlari (rang — currentColor) */
export function WaveLines({ className, count = 5, strokeWidth = 1.25, delay = 0 }: WaveLinesProps) {
  return (
    <svg aria-hidden viewBox="0 0 600 220" preserveAspectRatio="none" fill="none" className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}>
      {WAVES.slice(0, count).map((d, i) => (
        <motion.path
          key={d}
          d={d}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.18 + i * 0.07 }}
          transition={{ duration: 1.8, delay: delay + i * 0.12, ease: EASE }}
        />
      ))}
    </svg>
  );
}

/** Nozik plyonka donadorligi — tekis gradientlarga "jon" beradi */
export function Grain({ className }: { className?: string }) {
  return <div aria-hidden className={cn('bg-noise pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-overlay', className)} />;
}

/** Gradient banner bezagi: to'lqinlar + yorug'lik dog'i + donadorlik */
export function BannerDecor({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <motion.div
        className="absolute -top-16 -right-10 size-56 rounded-full bg-white/25 blur-3xl"
        animate={{ x: [0, -24, 0], y: [0, 14, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="absolute -bottom-24 -left-10 size-56 rounded-full bg-black/15 blur-3xl" />
      <WaveLines className="text-white" />
      <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,0.14)_50%,transparent_65%)]" />
      <Grain />
    </div>
  );
}
