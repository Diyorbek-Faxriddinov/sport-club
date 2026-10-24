import { ChevronDown, type LucideIcon } from 'lucide-react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const inputBase =
  'w-full rounded-xl border border-line bg-surface text-sm text-ink outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-subtle hover:border-subtle/50 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60';
const invalidCls = 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 hover:border-rose-400';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  invalid?: boolean;
  suffix?: ReactNode;
}

export function Input({ icon: Icon, invalid, suffix, className, ...props }: InputProps) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />}
      <input
        aria-invalid={invalid || undefined}
        className={cn(inputBase, 'h-11 px-3.5', Icon && 'pl-10', suffix && 'pr-16', invalid && invalidCls, className)}
        {...props}
      />
      {suffix && <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-semibold text-subtle">{suffix}</span>}
    </div>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
  icon?: LucideIcon;
}

export function Select({ invalid, icon: Icon, className, children, ...props }: SelectProps) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />}
      <select
        aria-invalid={invalid || undefined}
        className={cn(inputBase, 'h-11 cursor-pointer appearance-none pr-10 pl-3.5', Icon && 'pl-10', invalid && invalidCls, className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-subtle" />
    </div>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function Textarea({ invalid, className, ...props }: TextareaProps) {
  return <textarea aria-invalid={invalid || undefined} className={cn(inputBase, 'min-h-24 resize-y px-3.5 py-2.5', invalid && invalidCls, className)} {...props} />;
}
