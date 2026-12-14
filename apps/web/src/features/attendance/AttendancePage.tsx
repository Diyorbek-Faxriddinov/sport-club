import type { AttendanceStatus, ClassSession, RosterEntry } from '@sportklub/shared';
import { addDays, CLIENT_STATUS_LABELS, todayISO } from '@sportklub/shared';
import { Check, CheckCheck, ChevronLeft, ChevronRight, ClipboardCheck, Clock, Eraser, Lock, MapPin, Save, Users, X, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useClasses, useRoster, useSaveAttendance } from '@/api/hooks';
import { PhaseBadge } from '@/components/shared/ClassItem';
import { PageHeader } from '@/components/shared/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/Controls';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';
import { formatDayTitle } from '@/lib/format';
import { confirm } from '@/store/confirm';

type Marks = Record<number, AttendanceStatus | null>;

const OPTIONS: { value: AttendanceStatus; label: string; icon: LucideIcon; active: string }[] = [
  { value: 'present', label: 'Keldi', icon: Check, active: 'bg-emerald-500 text-white shadow-[0_6px_14px_-6px_rgba(16,185,129,0.9)]' },
  { value: 'late', label: 'Kechikdi', icon: Clock, active: 'bg-amber-500 text-white shadow-[0_6px_14px_-6px_rgba(245,158,11,0.9)]' },
  { value: 'absent', label: 'Kelmadi', icon: X, active: 'bg-rose-500 text-white shadow-[0_6px_14px_-6px_rgba(244,63,94,0.9)]' },
];

export default function AttendancePage() {
  const [params, setParams] = useSearchParams();
  const today = todayISO();
  const date = params.get('date') ?? today;
  const classId = Number(params.get('class')) || null;
  const classes = useClasses({ from: date, to: date });
  const roster = useRoster(classId);
  const save = useSaveAttendance();
  const [marks, setMarks] = useState<Marks>({});
  const [search, setSearch] = useState('');

  // Server ma'lumoti kelganda lokal belgilarni tiklaymiz
  const initial = useMemo<Marks>(() => Object.fromEntries((roster.data?.entries ?? []).map((e) => [e.clientId, e.status])), [roster.data]);
  useEffect(() => setMarks(initial), [initial]);

  const changed = useMemo(() => Object.keys(marks).filter((k) => marks[+k] !== initial[+k]).map(Number), [marks, initial]);
  const dirty = changed.length > 0;

  // Mashg'ulot tanlanmagan bo'lsa — birinchisini avtomatik tanlaymiz
  useEffect(() => {
    if (!classId && classes.data?.length) {
      const pick = classes.data.find((c) => c.markedCount === 0 && c.date <= today) ?? classes.data[0]!;
      setParams((p) => {
        const n = new URLSearchParams(p);
        n.set('class', String(pick.id));
        return n;
      }, { replace: true });
    }
  }, [classId, classes.data, setParams, today]);

  const guard = async () => !dirty || (await confirm({ tone: 'warning', title: "Saqlanmagan o'zgarishlar bor", description: `${changed.length} ta belgi saqlanmaydi. Davom etasizmi?`, confirmText: 'Ha, davom etish' }));

  const go = async (patch: { date?: string; class?: number | null }) => {
    if (!(await guard())) return;
    const n = new URLSearchParams(params);
    if (patch.date !== undefined) {
      n.set('date', patch.date);
      n.delete('class');
    }
    if (patch.class !== undefined) {
      if (patch.class) n.set('class', String(patch.class));
      else n.delete('class');
    }
    setSearch('');
    setParams(n, { replace: true });
  };

  const entries = roster.data?.entries ?? [];
  const visible = search ? entries.filter((e) => e.fullName.toLowerCase().includes(search.toLowerCase())) : entries;
  const counts = { present: 0, late: 0, absent: 0, none: 0 };
  for (const e of entries) counts[marks[e.clientId] ?? 'none']++;
  const editable = roster.data?.editable ?? false;

  const setAll = (status: AttendanceStatus | null) => setMarks(Object.fromEntries(entries.map((e) => [e.clientId, status])));

  const onSave = () => {
    if (!classId) return;
    save.mutate({ id: classId, input: { records: changed.map((id) => ({ clientId: id, status: marks[id] ?? null })) } });
  };

  return (
    <>
      <PageHeader title="Davomat" description="Mashg'ulotni tanlang va har bir a'zoning holatini bir bosishda belgilang." />

      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        {/* ── Kun va mashg'ulotlar ── */}
        <Card className="h-fit lg:sticky lg:top-24">
          <div className="border-b border-line p-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" aria-label="Oldingi kun" onClick={() => go({ date: addDays(date, -1) })}>
                <ChevronLeft className="size-4" />
              </Button>
              <Input type="date" value={date} max={addDays(today, 30)} onChange={(e) => e.target.value && go({ date: e.target.value })} aria-label="Sana" />
              <Button variant="outline" size="icon" aria-label="Keyingi kun" onClick={() => go({ date: addDays(date, 1) })}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-bold">{formatDayTitle(date)}</span>
              {date !== today && (
                <button type="button" onClick={() => go({ date: today })} className="text-xs font-bold text-brand-500 hover:underline">
                  Bugunga qaytish
                </button>
              )}
            </div>
          </div>
          <div className="space-y-1 p-2">
            {classes.isLoading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
            {classes.data?.length === 0 && <EmptyState icon={ClipboardCheck} title="Bu kunda mashg'ulot yo'q" className="py-10" />}
            {classes.data?.map((c) => (
              <ClassButton key={c.id} c={c} active={c.id === classId} onClick={() => c.id !== classId && go({ class: c.id })} />
            ))}
          </div>
        </Card>

        {/* ── Ro'yxat ── */}
        <Card className="@container relative min-h-[420px] overflow-hidden">
          {!classId ? (
            <EmptyState icon={Users} title="Mashg'ulotni tanlang" description="Chap tomondagi ro'yxatdan mashg'ulotni tanlang." className="py-24" />
          ) : roster.isError ? (
            <ErrorState error={roster.error} onRetry={() => roster.refetch()} className="py-24" />
          ) : !roster.data ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-10 w-1/2" />
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : (
            <motion.div key={classId} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
              <div className="border-b border-line p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="size-3 rounded-full" style={{ background: roster.data.session.groupColor ?? '#94a3b8' }} />
                      <h2 className="font-display text-lg font-semibold">{roster.data.session.title}</h2>
                      <PhaseBadge c={roster.data.session} />
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" />
                        {roster.data.session.startTime} – {roster.data.session.endTime}
                      </span>
                      {roster.data.session.groupName && <span className="font-semibold">{roster.data.session.groupName}</span>}
                      {roster.data.session.room && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5" />
                          {roster.data.session.room}
                        </span>
                      )}
                      <span>{roster.data.session.coachName}</span>
                    </div>
                  </div>
                  {editable && entries.length > 0 && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" icon={Eraser} onClick={() => setAll(null)}>
                        Tozalash
                      </Button>
                      <Button size="sm" variant="success" icon={CheckCheck} onClick={() => setAll('present')}>
                        Hammasi keldi
                      </Button>
                    </div>
                  )}
                </div>

                {/* Nilsen H8: konteyner tor bo'lsa sanagichlar 2 ustunda — yozuvlar kesilmaydi */}
                <div className="mt-4 grid grid-cols-2 gap-2 @xl:grid-cols-4">
                  <Counter label="Keldi" value={counts.present} color="#10b981" />
                  <Counter label="Kechikdi" value={counts.late} color="#f59e0b" />
                  <Counter label="Kelmadi" value={counts.absent} color="#f43f5e" />
                  <Counter label="Belgilanmagan" value={counts.none} color="#94a3b8" />
                </div>
                <ProgressBar value={entries.length ? ((entries.length - counts.none) / entries.length) * 100 : 0} className="mt-3" height="h-2" />
                {/* Nilsen H6: yorliqlar sig'maydigan kenglikda ikonkalar izohi — eslab qolish shart emas */}
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted @2xl:hidden">
                  {OPTIONS.map((o) => (
                    <span key={o.value} className="inline-flex items-center gap-1.5">
                      <o.icon className="size-3.5" strokeWidth={2.5} />
                      {o.label}
                    </span>
                  ))}
                </div>
              </div>

              {!editable && (
                <div className="flex items-center gap-2 border-b border-line bg-sky-500/8 px-5 py-3 text-[13px] font-medium text-sky-700 dark:text-sky-300">
                  <Lock className="size-4" />
                  Bu mashg'ulot hali boshlanmagan — davomatni mashg'ulot kunida belgilash mumkin.
                </div>
              )}

              {entries.length > 10 && (
                <div className="border-b border-line px-5 py-3">
                  <SearchInput value={search} onChange={setSearch} placeholder="Ro'yxatdan qidirish…" delay={100} />
                </div>
              )}

              {entries.length === 0 ? (
                <EmptyState icon={Users} title="Ro'yxat bo'sh" description="Bu mashg'ulotga guruh biriktirilmagan yoki guruhda a'zo yo'q." />
              ) : (
                <ul className="divide-y divide-line/70 pb-24">
                  {visible.map((e, i) => (
                    <RosterRow key={e.clientId} e={e} index={i} value={marks[e.clientId] ?? null} disabled={!editable} changed={changed.includes(e.clientId)} onChange={(v) => setMarks((m) => ({ ...m, [e.clientId]: v }))} />
                  ))}
                </ul>
              )}

              <AnimatePresence>
                {dirty && (
                  <motion.div
                    initial={{ y: 80, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 80, opacity: 0 }}
                    transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}
                    className="absolute inset-x-4 bottom-4 z-10 flex items-center gap-3 rounded-2xl border border-line bg-surface/95 p-3 pl-5 shadow-2xl backdrop-blur"
                  >
                    <span className="relative flex size-2.5">
                      <span className="absolute inset-0 animate-ping rounded-full bg-brand-500 opacity-60" />
                      <span className="relative size-2.5 rounded-full bg-brand-500" />
                    </span>
                    <span className="flex-1 text-sm font-semibold">{changed.length} ta o'zgarish saqlanmagan</span>
                    <Button variant="ghost" size="sm" onClick={() => setMarks(initial)}>
                      Bekor qilish
                    </Button>
                    <Button size="sm" icon={Save} loading={save.isPending} onClick={onSave}>
                      Saqlash
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </Card>
      </div>
    </>
  );
}

function ClassButton({ c, active, onClick }: { c: ClassSession; active: boolean; onClick: () => void }) {
  const done = c.rosterSize > 0 && c.markedCount >= c.rosterSize;
  return (
    <button type="button" onClick={onClick} className={cn('relative flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors', !active && 'hover:bg-surface-2')}>
      {active && <motion.span layoutId="att-class" className="absolute inset-0 rounded-xl bg-brand-500/8 ring-1 ring-brand-500/40" transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }} />}
      <span className="relative h-10 w-1 rounded-full" style={{ background: c.groupColor ?? '#94a3b8' }} />
      <span className="relative min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{c.title}</span>
        <span className="block text-xs text-subtle tabular-nums">
          {c.startTime}–{c.endTime}
          {c.groupName ? ` · ${c.groupName}` : ''}
        </span>
      </span>
      <span className="relative">
        {done ? (
          <Badge tone="success">
            <Check className="size-3" />
            {c.presentCount}/{c.rosterSize}
          </Badge>
        ) : c.markedCount ? (
          <Badge tone="warning">
            {c.markedCount}/{c.rosterSize}
          </Badge>
        ) : (
          <Badge tone="neutral">{c.rosterSize}</Badge>
        )}
      </span>
    </button>
  );
}

function Counter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border border-line px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-subtle uppercase">
        <span className="size-2 rounded-full" style={{ background: color }} />
        {label}
      </div>
      <motion.div key={value} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-0.5 font-display text-xl font-semibold tabular-nums">
        {value}
      </motion.div>
    </div>
  );
}

interface RowProps {
  e: RosterEntry;
  index: number;
  value: AttendanceStatus | null;
  disabled: boolean;
  changed: boolean;
  onChange: (v: AttendanceStatus | null) => void;
}

function RosterRow({ e, index, value, disabled, changed, onChange }: RowProps) {
  return (
    <motion.li
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.35) }}
      className={cn('flex flex-col gap-3 px-5 py-3 transition-colors sm:flex-row sm:items-center', changed && 'bg-brand-500/[0.04]')}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={e.fullName} size="sm" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-bold">{e.fullName}</span>
            {changed && <span className="size-1.5 shrink-0 rounded-full bg-brand-500" title="O'zgartirildi" />}
          </div>
          <div className="flex items-center gap-2 text-xs text-subtle">
            {e.phone}
            {e.membershipStatus !== 'active' && <Badge tone={e.membershipStatus === 'upcoming' ? 'info' : 'danger'}>{CLIENT_STATUS_LABELS[e.membershipStatus]}</Badge>}
          </div>
        </div>
      </div>
      <div className="flex gap-1.5 rounded-xl bg-surface-2 p-1" role="radiogroup" aria-label={`${e.fullName} holati`}>
        {OPTIONS.map((o) => {
          const on = value === o.value;
          return (
            <motion.button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={o.label}
              title={o.label}
              disabled={disabled}
              whileTap={{ scale: 0.9 }}
              onClick={() => onChange(on ? null : o.value)}
              className={cn(
                'flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-bold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none',
                on ? o.active : 'text-muted hover:bg-surface hover:text-ink',
              )}
            >
              <o.icon className="size-4" strokeWidth={2.5} />
              {/* Nilsen H6: yorliq ekran emas, ro'yxat kengligiga qarab ko'rinadi; ikonka yonida doim nom bor */}
              <span className="sm:hidden @2xl:inline">{o.label}</span>
            </motion.button>
          );
        })}
      </div>
    </motion.li>
  );
}
