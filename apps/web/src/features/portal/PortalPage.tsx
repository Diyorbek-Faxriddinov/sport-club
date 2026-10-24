import type { AttendanceRecord, AttendanceStatus, Membership } from '@sportklub/shared';
import { addDays, ATTENDANCE_LABELS, startOfWeek, todayISO, WEEKDAYS_SHORT } from '@sportklub/shared';
import { Activity, CalendarDays, Dumbbell, Flame, IdCard, Percent, Wallet } from 'lucide-react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import type { MouseEvent } from 'react';
import { usePortal } from '@/api/hooks';
import { PageLoader } from '@/components/layout/AppShell';
import { ClassItem } from '@/components/shared/ClassItem';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { ClientStatusBadge, PaymentMethodLabel, PaymentStatusBadge } from '@/components/shared/StatusBadges';
import { Card, CardHeader } from '@/components/ui/Card';
import { Grain, WaveLines } from '@/components/ui/Decor';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { ProgressBar, ProgressRing } from '@/components/ui/Progress';
import { STATUS_COLORS } from '@/lib/colors';
import { cn } from '@/lib/cn';
import { formatDate, formatDateLong, formatMoney, formatPercent, formatRelativeDay, greeting } from '@/lib/format';

export default function PortalPage() {
  const { data, isLoading, isError, error, refetch } = usePortal();
  if (isLoading) return <PageLoader />;
  if (isError || !data) return <ErrorState error={error} onRetry={() => refetch()} className="py-24" />;

  const { client, membership: m, stats } = data;

  return (
    <>
      <PageHeader eyebrow="Shaxsiy kabinet" title={`${greeting()}, ${client.fullName.split(' ')[0]}!`} description="Abonementingiz, jadvalingiz va natijalaringiz shu yerda." />

      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <PassCard m={m} name={client.fullName} memberId={client.id} group={client.groupName} />

        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-1 xl:gap-3">
          <StatCard index={0} label="Tashriflar (30 kun)" value={stats.visits30d} icon={Activity} tone="brand" />
          <StatCard index={1} label="Davomat ko'rsatkichi" value={stats.attendanceRate} format={formatPercent} icon={Percent} tone="emerald" />
          <StatCard
            index={2}
            label="Ketma-ket faol haftalar"
            value={stats.streakWeeks}
            icon={Flame}
            tone="amber"
            footer={stats.streakWeeks >= 3 && <span className="font-semibold text-amber-600 dark:text-amber-400">Zo'r ketyapsiz! 🔥</span>}
          />
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Yaqin mashg'ulotlar"
            subtitle={client.groupName ? `${client.groupName} · keyingi 7 kun` : undefined}
            icon={
              <div className="grid size-10 place-items-center rounded-xl bg-indigo-500/12 text-indigo-500">
                <CalendarDays className="size-5" />
              </div>
            }
          />
          <div className="space-y-1 p-3">
            {data.upcomingClasses.length === 0 && (
              <EmptyState icon={Dumbbell} title="Rejalashtirilgan mashg'ulot yo'q" description={client.groupName ? undefined : "Siz hali guruhga biriktirilmagansiz."} className="py-8" />
            )}
            {data.upcomingClasses.map((c) => (
              <ClassItem key={c.id} c={c} showDate />
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Faollik xaritasi" subtitle="So'nggi 12 hafta" />
          <Heatmap records={data.attendance} />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Abonementlar tarixi"
            icon={
              <div className="grid size-10 place-items-center rounded-xl bg-brand-500/12 text-brand-500">
                <IdCard className="size-5" />
              </div>
            }
          />
          <ul className="space-y-1 p-3">
            {data.memberships.map((x) => (
              <li key={x.id} className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-surface-2">
                <span className="h-10 w-1 rounded-full" style={{ background: x.planColor }} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{x.planName}</div>
                  <div className="text-xs text-subtle">
                    {formatDate(x.startDate)} — {formatDate(x.endDate)}
                  </div>
                </div>
                <ClientStatusBadge status={x.status} />
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="To'lovlar"
            icon={
              <div className="grid size-10 place-items-center rounded-xl bg-emerald-500/12 text-emerald-500">
                <Wallet className="size-5" />
              </div>
            }
          />
          <ul className="space-y-1 p-3">
            {data.payments.length === 0 && <EmptyState icon={Wallet} title="To'lovlar yo'q" className="py-8" />}
            {data.payments.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-surface-2">
                <div className="min-w-0 flex-1">
                  <div className="font-bold tabular-nums">{formatMoney(p.amount)}</div>
                  <div className="flex items-center gap-2 text-xs text-subtle">
                    {formatDate(p.paidOn)} · <PaymentMethodLabel method={p.method} />
                  </div>
                </div>
                <PaymentStatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

/** Interaktiv a'zolik kartasi — sichqoncha bilan 3D egiladi */
function PassCard({ m, name, memberId, group }: { m: Membership | null; name: string; memberId: number; group: string | null }) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const glare = useMotionTemplate`radial-gradient(500px circle at ${mx}px ${my}px, rgba(255,255,255,0.22), transparent 45%)`;

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    rx.set((0.5 - py) * 10);
    ry.set((px - 0.5) * 14);
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  const active = m?.status === 'active';
  const ratio = m ? (m.status === 'active' ? m.daysLeft / m.totalDays : m.status === 'upcoming' ? 1 : 0) : 0;

  return (
    <div style={{ perspective: 1200 }}>
      <motion.div
        initial={{ opacity: 0, y: 24, rotateX: 12 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className={cn(
          'relative min-h-[260px] overflow-hidden rounded-[28px] p-7 text-white shadow-[0_30px_60px_-25px_rgba(255,77,46,0.7)]',
          m ? 'bg-brand-gradient animate-gradient bg-[length:200%_200%]' : 'bg-gradient-to-br from-slate-600 to-slate-800 shadow-xl',
        )}
      >
        <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 size-72 rounded-full bg-black/15 blur-3xl" />
        {/* Kartaning "gilos" teksturasi: pastki qismida oqim chiziqlari */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4">
          <WaveLines className="text-white" delay={0.3} />
        </div>
        <Grain />
        <motion.div className="pointer-events-none absolute inset-0" style={{ background: glare }} />

        <div className="relative flex h-full flex-col justify-between gap-8">
          <div className="flex items-start justify-between">
            <div>
              <div className="font-display text-sm font-bold tracking-[0.2em]">SPORT KLUB</div>
              <div className="mt-1 text-xs font-semibold text-white/70">A'zolik kartasi</div>
            </div>
            <div className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">{m ? (active ? 'Faol' : m.status === 'upcoming' ? 'Boshlanmagan' : 'Tugagan') : "Abonement yo'q"}</div>
          </div>

          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="font-display text-2xl font-semibold sm:text-3xl">{m?.planName ?? '—'}</div>
              <div className="mt-1 text-sm text-white/80">
                {m ? (
                  <>
                    {formatDateLong(m.startDate)} — {formatDateLong(m.endDate)}
                    <br />
                    {active ? `${formatRelativeDay(m.endDate)} tugaydi` : m.status === 'upcoming' ? `${formatRelativeDay(m.startDate)} boshlanadi` : 'Yangilash uchun administratorga murojaat qiling'}
                  </>
                ) : (
                  'Abonement rasmiylashtirish uchun administratorga murojaat qiling'
                )}
              </div>
              {m?.visitLimit && (
                <div className="mt-3 max-w-56">
                  <div className="mb-1 flex justify-between text-xs font-semibold text-white/80">
                    <span>Tashriflar</span>
                    <span>
                      {m.visitsUsed} / {m.visitLimit}
                    </span>
                  </div>
                  <ProgressBar value={(m.visitsUsed / m.visitLimit) * 100} color="#ffffff" className="bg-white/25" />
                </div>
              )}
            </div>
            {m && (
              <ProgressRing value={ratio} size={108} stroke={9} color="#ffffff" className="[&_circle:first-child]:text-white/20">
                <div className="text-center">
                  <div className="font-display text-2xl leading-none font-semibold">{m.status === 'expired' ? 0 : m.daysLeft}</div>
                  <div className="mt-1 text-[10px] font-bold tracking-wide text-white/75 uppercase">kun</div>
                </div>
              </ProgressRing>
            )}
          </div>

          <div className="flex items-end justify-between border-t border-white/20 pt-4 text-sm">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-white/60 uppercase">A'zo</div>
              <div className="font-bold">{name}</div>
            </div>
            {group && (
              <div className="text-center">
                <div className="text-[10px] font-bold tracking-wider text-white/60 uppercase">Guruh</div>
                <div className="font-bold">{group}</div>
              </div>
            )}
            <div className="text-right">
              <div className="text-[10px] font-bold tracking-wider text-white/60 uppercase">ID</div>
              <div className="font-bold tabular-nums">#{String(memberId).padStart(6, '0')}</div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const RANK: Record<AttendanceStatus, number> = { present: 3, late: 2, absent: 1 };

function Heatmap({ records }: { records: AttendanceRecord[] }) {
  const today = todayISO();
  const weeks = 12;
  const start = addDays(startOfWeek(today), -7 * (weeks - 1));
  const byDay = new Map<string, AttendanceStatus>();
  for (const r of records) {
    const prev = byDay.get(r.date);
    if (!prev || RANK[r.status] > RANK[prev]) byDay.set(r.date, r.status);
  }

  return (
    <div className="p-5">
      <div className="flex gap-2">
        <div className="grid grid-rows-7 gap-1.5 pt-0.5 text-[10px] font-semibold text-subtle">
          {WEEKDAYS_SHORT.map((d, i) => (
            <span key={d} className={cn('h-5 leading-5', i % 2 && 'invisible')}>
              {d}
            </span>
          ))}
        </div>
        <div className="grid flex-1 grid-flow-col grid-rows-7 gap-1.5">
          {Array.from({ length: weeks * 7 }, (_, i) => {
            const d = addDays(start, Math.floor(i / 7) * 7 + (i % 7));
            const s = byDay.get(d);
            const future = d > today;
            return (
              <motion.span
                key={d}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: Math.floor(i / 7) * 0.035 + (i % 7) * 0.01 }}
                title={`${formatDate(d)}${s ? ` — ${ATTENDANCE_LABELS[s]}` : ''}`}
                className={cn('h-5 rounded-[5px]', !s && (future ? 'bg-transparent ring-1 ring-line ring-inset' : 'bg-surface-3'), d === today && 'ring-2 ring-brand-500')}
                style={s ? { background: STATUS_COLORS[s] } : undefined}
              />
            );
          })}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted">
        {(['present', 'late', 'absent'] as const).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px]" style={{ background: STATUS_COLORS[s] }} />
            {ATTENDANCE_LABELS[s]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[4px] bg-surface-3" />
          Mashg'ulot yo'q
        </span>
      </div>
    </div>
  );
}
