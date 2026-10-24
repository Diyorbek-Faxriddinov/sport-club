import { avatarGradient } from '@/lib/colors';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/format';

const sizes = {
  xs: 'size-7 text-[10px] rounded-lg',
  sm: 'size-9 text-xs rounded-xl',
  md: 'size-11 text-sm rounded-2xl',
  lg: 'size-16 text-xl rounded-[1.25rem]',
  xl: 'size-24 text-3xl rounded-[1.75rem]',
} as const;

export function Avatar({ name, size = 'sm', className, ring }: { name: string; size?: keyof typeof sizes; className?: string; ring?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center font-display font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]',
        ring && 'ring-4 ring-surface',
        sizes[size],
        className,
      )}
      style={{ background: avatarGradient(name) }}
    >
      {initials(name)}
    </div>
  );
}
