import type { ClassSession } from '@sportklub/shared';
import { addDays, minutesToTime, parseISODate, timeToMinutes, todayISO, WEEKDAYS_SHORT } from '@sportklub/shared';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { alpha } from '@/lib/colors';
import { cn } from '@/lib/cn';

const HOUR = 60; // px / soat

interface Props {
  weekStart: string;
  classes: ClassSession[];
  onOpen: (c: ClassSession) => void;
  /** Bo'sh joyni bosish (faqat admin) */
  onSlot?: (date: string, time: string) => void;
}

interface Placed {
  c: ClassSession;
  lane: number;
  lanes: number;
}

/** Bir kundagi ustma-ust tushgan mashg'ulotlarni yo'laklarga ajratadi */
function layoutDay(items: ClassSession[]): Placed[] {
  const sorted = [...items].sort((a, b) => a.startTime.localeCompare(b.startTime) || b.endTime.localeCompare(a.endTime));
  const out: Placed[] = [];
  let cluster: Placed[] = [];
  let clusterEnd = '';
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((p) => p.lane + 1));
    cluster.forEach((p) => (p.lanes = lanes));
    out.push(...cluster);
    cluster = [];
  };
  for (const c of sorted) {
    if (cluster.length && c.startTime >= clusterEnd) flush();
    const used = new Set(cluster.filter((p) => p.c.endTime > c.startTime).map((p) => p.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    cluster.push({ c, lane, lanes: 1 });
    if (c.endTime > clusterEnd) clusterEnd = c.endTime;
  }
  if (cluster.length) flush();
  return out;
}

function useNowMinutes() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now.getHours() * 60 + now.getMinutes();
}

export function WeekView({ weekStart, classes, onOpen, onSlot }: Props) {
  const today = todayISO();
  const nowMin = useNowMinutes();
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const [startHour, endHour] = useMemo(() => {
    let lo = 7;
    let hi = 21;
    for (const c of classes) {
      lo = Math.min(lo, Math.floor(timeToMinutes(c.startTime) / 60));
      hi = Math.max(hi, Math.ceil(timeToMinutes(c.endTime) / 60));
    }
    return [Math.max(0, lo), Math.min(24, hi)];
  }, [classes]);

  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const byDay = useMemo(() => {
    const m = new Map<string, Placed[]>();
    for (const d of days) m.set(d, layoutDay(classes.filter((c) => c.date === d)));
    return m;
  }, [classes, days]);

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[880px]">
        {/* Kun sarlavhalari */}
        <div className="sticky top-0 z-10 grid grid-cols-[56px_repeat(7,1fr)] border-b border-line bg-surface">
          <div />
          {days.map((d, i) => {
            const isToday = d === today;
            return (
              <div key={d} className="flex flex-col items-center gap-1 py-3">
                <span className={cn('text-[11px] font-bold tracking-wider uppercase', isToday ? 'text-brand-500' : 'text-subtle')}>{WEEKDAYS_SHORT[i]}</span>
                <span
                  className={cn(
                    'grid size-9 place-items-center rounded-xl font-display text-[15px] font-semibold',
                    isToday ? 'bg-brand-gradient text-white shadow-[0_8px_18px_-8px_rgba(255,77,46,0.9)]' : 'text-ink',
                  )}
                >
                  {parseISODate(d).getDate()}
                </span>
              </div>
            );
          })}
        </div>

        {/* Setka */}
        <div className="relative grid grid-cols-[56px_repeat(7,1fr)]" style={{ height: hours.length * HOUR }}>
          <div className="relative">
            {hours.map((h, i) => (
              <div key={h} className="absolute right-2 -translate-y-1/2 text-[11px] font-semibold text-subtle tabular-nums" style={{ top: i * HOUR }}>
                {i === 0 ? '' : `${String(h).padStart(2, '0')}:00`}
              </div>
            ))}
          </div>

          {days.map((d, di) => {
            const isToday = d === today;
            return (
              <div
                key={d}
                className={cn('relative border-l border-line/70', isToday && 'bg-brand-500/[0.03]', onSlot && 'cursor-copy')}
                onClick={(e) => {
                  if (!onSlot || e.target !== e.currentTarget) return;
                  const y = e.nativeEvent.offsetY;
                  const min = startHour * 60 + Math.floor(y / HOUR) * 60 + (y % HOUR >= HOUR / 2 ? 30 : 0);
                  onSlot(d, minutesToTime(Math.min(min, 23 * 60)));
                }}
              >
                {hours.map((h, i) => (
                  <div key={h} className="pointer-events-none absolute inset-x-0 border-t border-line/60" style={{ top: i * HOUR }} />
                ))}

                {byDay.get(d)!.map(({ c, lane, lanes }, ci) => {
                  const top = ((timeToMinutes(c.startTime) - startHour * 60) / 60) * HOUR;
                  const height = Math.max(26, ((timeToMinutes(c.endTime) - timeToMinutes(c.startTime)) / 60) * HOUR - 3);
                  const color = c.groupColor ?? '#64748b';
                  const past = c.date < today || (isToday && timeToMinutes(c.endTime) <= nowMin);
                  return (
                    <motion.button
                      key={c.id}
                      type="button"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: di * 0.03 + ci * 0.02, duration: 0.3 }}
                      whileHover={{ scale: 1.03, zIndex: 5 }}
                      onClick={() => onOpen(c)}
                      className={cn('absolute overflow-hidden rounded-lg border-l-[3px] px-2 py-1 text-left shadow-sm transition-shadow hover:shadow-lg', past && 'opacity-60')}
                      style={{
                        top: top + 1,
                        height,
                        left: `calc(${(lane / lanes) * 100}% + 3px)`,
                        width: `calc(${100 / lanes}% - 6px)`,
                        background: alpha(color, 0.14),
                        borderColor: color,
                      }}
                    >
                      <div className="truncate text-[12px] leading-tight font-bold" style={{ color }}>
                        {c.title}
                      </div>
                      {height > 34 && (
                        <div className="truncate text-[11px] text-muted tabular-nums">
                          {c.startTime}–{c.endTime}
                        </div>
                      )}
                      {height > 52 && <div className="truncate text-[11px] text-subtle">{c.room ?? c.coachName}</div>}
                    </motion.button>
                  );
                })}

                {isToday && nowMin >= startHour * 60 && nowMin <= endHour * 60 && (
                  <div className="pointer-events-none absolute inset-x-0 z-[6]" style={{ top: ((nowMin - startHour * 60) / 60) * HOUR }}>
                    <div className="relative h-0.5 bg-rose-500">
                      <span className="absolute -top-[5px] -left-[6px] size-3 animate-pulse-ring rounded-full bg-rose-500" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
