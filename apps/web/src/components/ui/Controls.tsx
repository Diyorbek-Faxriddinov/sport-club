import { Check, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/cn';
import { SWATCHES } from '@/lib/colors';
import { Input } from './Input';

interface SearchInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  delay?: number;
  autoFocus?: boolean;
}

/** Kechiktirilgan (debounce) qidiruv maydoni */
export function SearchInput({ value, onChange, placeholder = 'Qidirish…', className, delay = 300, autoFocus }: SearchInputProps) {
  const [text, setText] = useState(value);
  const debounced = useDebounce(text, delay);

  useEffect(() => {
    if (debounced !== value) onChange(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    if (value !== debounced) setText(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className={cn('relative', className)}>
      <Input icon={Search} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="pr-9" autoFocus={autoFocus} type="search" />
      {text && (
        <button
          type="button"
          aria-label="Tozalash"
          onClick={() => {
            setText('');
            onChange('');
          }}
          className="absolute top-1/2 right-2.5 grid size-6 -translate-y-1/2 place-items-center rounded-md text-subtle hover:bg-surface-3 hover:text-ink"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, description, disabled }: SwitchProps) {
  return (
    <label className={cn('flex cursor-pointer items-start justify-between gap-4', disabled && 'cursor-not-allowed opacity-60')}>
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block text-sm font-semibold">{label}</span>}
          {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300', checked ? 'bg-brand-500' : 'bg-surface-3 ring-1 ring-line ring-inset')}
      >
        <motion.span layout transition={{ type: 'spring', bounce: 0.35, duration: 0.35 }} className={cn('size-5 rounded-full bg-white shadow-md', checked && 'ml-auto')} />
      </button>
    </label>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Rang">
      {SWATCHES.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          onClick={() => onChange(c)}
          className="relative grid size-8 place-items-center rounded-xl transition-transform hover:scale-110 active:scale-95"
          style={{ background: c }}
        >
          {value === c && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5 }}>
              <Check className="size-4 text-white" strokeWidth={3} />
            </motion.span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Checkbox ko'rinishidagi tanlov */
export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium select-none">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn('grid size-5 place-items-center rounded-md border transition-colors', checked ? 'border-brand-500 bg-brand-500 text-white' : 'border-line bg-surface hover:border-subtle')}
      >
        {checked && (
          <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <Check className="size-3.5" strokeWidth={3.5} />
          </motion.span>
        )}
      </button>
      {label}
    </label>
  );
}
