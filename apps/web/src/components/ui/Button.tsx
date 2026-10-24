import { LoaderCircle, type LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const variants = {
  primary:
    'bg-brand-gradient text-white shadow-[0_8px_20px_-10px_rgba(255,77,46,0.9)] hover:shadow-[0_14px_28px_-10px_rgba(255,77,46,0.9)] hover:brightness-[1.07]',
  secondary: 'bg-surface-3 text-ink hover:bg-line',
  outline: 'border border-line bg-surface text-ink hover:border-subtle/50 hover:bg-surface-2',
  ghost: 'text-muted hover:bg-surface-3 hover:text-ink',
  danger: 'bg-rose-500 text-white shadow-[0_8px_20px_-10px_rgba(244,63,94,0.9)] hover:bg-rose-600',
  success: 'bg-emerald-500 text-white shadow-[0_8px_20px_-10px_rgba(16,185,129,0.9)] hover:bg-emerald-600',
  volt: 'bg-volt-400 text-[#10160a] shadow-[0_8px_24px_-10px_rgba(205,245,66,0.9)] hover:bg-volt-300',
} as const;

const sizes = {
  sm: 'h-9 gap-1.5 rounded-xl px-3 text-[13px]',
  md: 'h-11 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-12 gap-2 rounded-2xl px-6 text-[15px]',
  icon: 'size-10 rounded-xl',
  'icon-sm': 'size-8 rounded-lg',
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  icon: Icon,
  iconRight: IconRight,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-semibold transition-all duration-200 ease-spring active:scale-[0.96] disabled:pointer-events-none disabled:opacity-55',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : Icon && <Icon className="size-4 shrink-0" strokeWidth={2.25} />}
      {children}
      {IconRight && !loading && <IconRight className="size-4 shrink-0" strokeWidth={2.25} />}
    </button>
  );
}
