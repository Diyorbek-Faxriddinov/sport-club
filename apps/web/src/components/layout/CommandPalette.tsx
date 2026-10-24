import { can } from '@sportklub/shared';
import { CornerDownLeft, Search, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { useClients } from '@/api/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/cn';
import { navFor } from '@/lib/navigation';
import { useCurrentUser } from '@/store/auth';

interface Item {
  id: string;
  label: string;
  hint: string;
  icon: ReactNode;
  run: () => void;
}

/** Ctrl/⌘ + K — sahifalar va mijozlar bo'yicha tezkor o'tish */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const search = useDebounce(text.trim(), 200);
  const canClients = can(user.role, 'clients.view');
  const { data } = useClients({ search, pageSize: 6 }, open && canClients && search.length >= 2);

  useEffect(() => {
    if (open) {
      setText('');
      setActive(0);
      setTimeout(() => input.current?.focus(), 30);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const q = text.trim().toLowerCase();
    const go = (to: string) => () => {
      navigate(to);
      onClose();
    };
    const pages = navFor(user.role)
      .filter((n) => !q || n.label.toLowerCase().includes(q) || n.keywords?.includes(q))
      .map((n) => ({ id: n.to, label: n.label, hint: n.section, icon: <n.icon className="size-4" />, run: go(n.to) }));
    const clients =
      search.length >= 2
        ? (data?.items ?? []).map((c) => ({ id: `c${c.id}`, label: c.fullName, hint: c.phone, icon: <Avatar name={c.fullName} size="xs" />, run: go(`/clients/${c.id}`) }))
        : [];
    return [...clients, ...pages];
  }, [text, search, data, user.role, navigate, onClose]);

  useEffect(() => setActive(0), [items.length]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div className="absolute inset-0 bg-[#05080d]/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Tezkor qidiruv"
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
            className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Search className="size-5 text-subtle" />
              <input
                ref={input}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={canClients ? 'Sahifa yoki mijoz nomini yozing…' : 'Sahifa nomini yozing…'}
                className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActive((a) => Math.min(a + 1, items.length - 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActive((a) => Math.max(a - 1, 0));
                  } else if (e.key === 'Enter') {
                    items[active]?.run();
                  } else if (e.key === 'Escape') {
                    onClose();
                  }
                }}
              />
              <kbd className="rounded-md border border-line px-1.5 py-0.5 text-[10px] font-bold text-subtle">ESC</kbd>
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {items.length === 0 && (
                <li className="flex flex-col items-center gap-2 py-10 text-sm text-muted">
                  <User className="size-5 text-subtle" />
                  Hech narsa topilmadi
                </li>
              )}
              {items.map((it, i) => (
                <li key={it.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={it.run}
                    className={cn('relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', i === active && 'bg-surface-3')}
                  >
                    <span className={cn('grid size-8 place-items-center rounded-lg text-muted', i === active ? 'bg-surface text-brand-500' : 'bg-surface-2')}>{it.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{it.label}</span>
                      <span className="block truncate text-xs text-subtle">{it.hint}</span>
                    </span>
                    {i === active && <CornerDownLeft className="size-4 text-subtle" />}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
