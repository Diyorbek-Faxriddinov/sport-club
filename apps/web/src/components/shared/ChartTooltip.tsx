import { useIsDark } from '@/store/theme';

interface TooltipRow {
  name?: string | number;
  value?: number | string | readonly (number | string)[];
  color?: string;
  dataKey?: string | number | ((obj: unknown) => unknown);
  payload?: { fill?: string };
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: readonly TooltipRow[];
  label?: string | number;
  labelFormatter?: (label: string) => string;
  valueFormatter?: (v: number) => string;
  names?: Record<string, string>;
}

/** Recharts uchun mavzuga mos tooltip */
export function ChartTooltip({ active, payload, label, labelFormatter, valueFormatter = (v) => String(v), names }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-xl border border-line bg-surface/95 px-3 py-2.5 text-xs shadow-xl backdrop-blur">
      {label !== undefined && label !== '' && <div className="mb-1.5 font-bold text-ink">{labelFormatter ? labelFormatter(String(label)) : label}</div>}
      <div className="space-y-1">
        {payload.map((p, i) => {
          const key = String(typeof p.dataKey === 'function' ? i : (p.dataKey ?? p.name ?? i));
          return (
            <div key={key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="size-2 rounded-full" style={{ background: p.color ?? p.payload?.fill }} />
                {names?.[key] ?? p.name}
              </span>
              <span className="font-bold text-ink tabular-nums">{valueFormatter(Number(p.value))}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** O'qlar va setka uchun mavzu ranglari */
export function useChartTheme() {
  const dark = useIsDark();
  return {
    grid: dark ? '#1f2a38' : '#e8ecf2',
    axis: dark ? '#6b7789' : '#8792a4',
    cursor: dark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
  };
}
