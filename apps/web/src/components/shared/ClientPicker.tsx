import type { Client } from '@sportklub/shared';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useClients } from '@/api/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { inputBase } from '@/components/ui/Input';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/cn';
import { ClientStatusBadge } from './StatusBadges';

interface ClientPickerProps {
  value: Pick<Client, 'id' | 'fullName'> | null;
  onChange: (c: Client | null) => void;
  invalid?: boolean;
  disabled?: boolean;
}

/** Qidiruvli mijoz tanlagich (combobox) */
export function ClientPicker({ value, onChange, invalid, disabled }: ClientPickerProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const search = useDebounce(text, 200);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { data, isFetching } = useClients({ search, pageSize: 8 }, open);
  const items = data?.items ?? [];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => setActive(0), [search]);

  const choose = (c: Client) => {
    onChange(c);
    setOpen(false);
    setText('');
  };

  return (
    <div ref={box} className="relative">
      {value && !open ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setOpen(true);
            setTimeout(() => input.current?.focus(), 0);
          }}
          className={cn(inputBase, 'flex h-11 items-center gap-2.5 px-2.5 text-left', invalid && 'border-rose-400')}
        >
          <Avatar name={value.fullName} size="xs" />
          <span className="flex-1 truncate font-semibold">{value.fullName}</span>
          {!disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Tozalash"
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              className="grid size-6 place-items-center rounded-md text-subtle hover:bg-surface-3 hover:text-ink"
            >
              <X className="size-3.5" />
            </span>
          )}
        </button>
      ) : (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
          <input
            ref={input}
            value={text}
            disabled={disabled}
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid || undefined}
            placeholder="Ism yoki telefon bo'yicha qidiring…"
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setText(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, items.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter' && items[active]) {
                e.preventDefault();
                choose(items[active]);
              } else if (e.key === 'Escape') {
                e.stopPropagation();
                setOpen(false);
              }
            }}
            className={cn(inputBase, 'h-11 pr-10 pl-10', invalid && 'border-rose-400')}
          />
          <ChevronsUpDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-subtle" />
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute z-30 mt-2 max-h-72 w-full overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-2xl"
          >
            {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">{isFetching ? 'Qidirilmoqda…' : 'Mijoz topilmadi'}</li>}
            {items.map((c, i) => (
              <li
                key={c.id}
                role="option"
                aria-selected={value?.id === c.id}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(c);
                }}
                className={cn('flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2', i === active && 'bg-surface-3')}
              >
                <Avatar name={c.fullName} size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{c.fullName}</div>
                  <div className="text-xs text-subtle">{c.phone}</div>
                </div>
                <ClientStatusBadge status={c.status} />
                {value?.id === c.id && <Check className="size-4 text-brand-500" />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
