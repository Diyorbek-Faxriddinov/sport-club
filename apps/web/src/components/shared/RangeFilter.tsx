import type { DateRange } from '@sportklub/shared';
import { CalendarRange } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Input } from '@/components/ui/Input';
import { Segmented } from '@/components/ui/Segmented';
import { rangePresets, type RangeKey } from '@/lib/ranges';

export interface RangeValue extends DateRange {
  key: RangeKey | 'custom';
}

export function rangeFromKey(key: RangeKey): RangeValue {
  const r = rangePresets().find((p) => p.key === key)!;
  return { key, from: r.from, to: r.to };
}

interface RangeFilterProps {
  value: RangeValue;
  onChange: (v: RangeValue) => void;
  presets?: RangeKey[];
}

/** Tayyor davrlar + ixtiyoriy sana oralig'i */
export function RangeFilter({ value, onChange, presets = ['today', 'week', 'month', 'prevMonth', 'quarter', 'year', 'all'] }: RangeFilterProps) {
  const options = [
    ...rangePresets()
      .filter((p) => presets.includes(p.key))
      .map((p) => ({ value: p.key as RangeKey | 'custom', label: p.label })),
    { value: 'custom' as const, label: 'Oraliq', icon: CalendarRange },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Segmented
        value={value.key}
        options={options}
        aria-label="Davr"
        onChange={(k) => (k === 'custom' ? onChange({ ...value, key: 'custom' }) : onChange(rangeFromKey(k)))}
      />
      <AnimatePresence>
        {value.key === 'custom' && (
          <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="flex items-center gap-2">
            <Input type="date" value={value.from ?? ''} onChange={(e) => onChange({ ...value, from: e.target.value || undefined })} className="h-10 w-40" aria-label="Boshlanish" />
            <span className="text-subtle">—</span>
            <Input type="date" value={value.to ?? ''} onChange={(e) => onChange({ ...value, to: e.target.value || undefined })} className="h-10 w-40" aria-label="Tugash" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
