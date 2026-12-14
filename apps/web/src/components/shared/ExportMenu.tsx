import { Braces, ChevronDown, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ExporterFactory, type ExportFormat } from '@/lib/export/exporters';

const ICONS = { csv: FileSpreadsheet, json: Braces, html: Printer } as const;

interface ExportMenuProps {
  onExport: (format: ExportFormat) => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  label?: string;
}

/** Format tanlovi — ro'yxat ExporterFactory'dan olinadi, yangi format avtomatik chiqadi */
export function ExportMenu({ onExport, loading, disabled, label = 'Eksport' }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={box} className="relative no-print">
      <Button variant="outline" icon={Download} iconRight={ChevronDown} loading={loading} disabled={disabled} onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
        {label}
      </Button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-30 mt-2 w-52 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-2xl"
          >
            {ExporterFactory.formats().map((e) => {
              const Icon = ICONS[e.format];
              return (
                <li key={e.format}>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      void onExport(e.format);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold hover:bg-surface-3"
                  >
                    <Icon className="size-4 text-subtle" />
                    {e.label}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
