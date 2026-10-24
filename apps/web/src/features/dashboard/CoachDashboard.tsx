import { todayISO } from '@sportklub/shared';
import { Activity, ArrowRight, CalendarDays, CalendarRange, ClipboardCheck, Layers, TriangleAlert } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCoachDashboard } from '@/api/hooks';
import { ChartTooltip, useChartTheme } from '@/components/shared/ChartTooltip';
import { ClassItem, classPhase } from '@/components/shared/ClassItem';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { formatDate, formatDayTitle, formatPercent, greeting } from '@/lib/format';
import { useCurrentUser } from '@/store/auth';

export function CoachDashboard() {
  const user = useCurrentUser();
  const { data, isError, error, refetch } = useCoachDashboard();
  const ct = useChartTheme();

  if (isError) return <ErrorState error={error} onRetry={() => refetch()} className="py-24" />;

  return (
    <>
      <PageHeader
        eyebrow={formatDayTitle(todayISO())}
        title={
          <>
            {greeting()}, <span className="text-gradient">{user.fullName.split(' ')[0]}</span>
          </>
        }
        description="Bugungi mashg'ulotlaringiz va guruhlaringiz davomati."
        actions={
          <Link to="/attendance">
            <Button icon={ClipboardCheck}>Davomat qilish</Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label="Bugungi mashg'ulotlar" value={data?.todayClasses.length} icon={CalendarDays} tone="brand" />
        <StatCard index={1} label="Shu haftada" value={data?.weekClassCount} icon={CalendarRange} tone="indigo" />
        <StatCard index={2} label="Guruhlarim" value={data?.groups.length} icon={Layers} tone="sky" />
        <StatCard index={3} label="Davomat (30 kun)" value={data?.attendanceRate30d} format={formatPercent} icon={Activity} tone="emerald" />
      </div>

      {data && data.unmarkedClasses.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 overflow-hidden rounded-2xl border border-amber-500/35 bg-amber-500/8">
          <div className="flex items-center gap-3 px-5 py-4">
            <div className="grid size-10 place-items-center rounded-xl bg-amber-500/15 text-amber-500">
              <TriangleAlert className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold">Belgilanmagan davomat: {data.unmarkedClasses.length} ta mashg'ulot</div>
              <div className="text-[13px] text-muted">So'nggi 2 hafta ichida o'tgan, lekin davomati kiritilmagan mashg'ulotlar.</div>
            </div>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-4">
            {data.unmarkedClasses.map((c) => (
              <Link
                key={c.id}
                to={`/attendance?class=${c.id}&date=${c.date}`}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-500/30 bg-surface px-3 py-2 text-[13px] font-semibold transition hover:-translate-y-0.5 hover:border-amber-500"
              >
                <span className="size-2 rounded-full" style={{ background: c.groupColor ?? '#94a3b8' }} />
                {c.title} · {formatDate(c.date, false)}
                <ArrowRight className="size-3.5 text-subtle" />
              </Link>
            ))}
          </div>
        </motion.div>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader title="Bugungi mashg'ulotlar" subtitle={formatDayTitle(todayISO())} />
          <div className="space-y-2 p-3">
            {!data && [0, 1].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
            {data?.todayClasses.length === 0 && <EmptyState icon={CalendarDays} title="Bugun mashg'ulot yo'q" description="Dam oling — keyingi mashg'ulotlar pastda." className="py-10" />}
            {data?.todayClasses.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06 }}>
                <ClassItem
                  c={c}
                  className="border-line"
                  action={
                    <Link to={`/attendance?class=${c.id}&date=${c.date}`}>
                      <Button size="sm" variant={classPhase(c) === 'upcoming' ? 'outline' : 'primary'} disabled={classPhase(c) === 'upcoming' && c.date > todayISO()}>
                        {c.markedCount ? 'Tahrirlash' : 'Davomat'}
                      </Button>
                    </Link>
                  }
                />
              </motion.div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Davomat dinamikasi" subtitle="So'nggi mashg'ulotlaringiz, %" />
          <div className="h-64 px-2 pt-4 pb-3">
            {data ? (
              data.attendanceTrend.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.attendanceTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={ct.grid} strokeDasharray="4 4" />
                    <XAxis dataKey="date" tickFormatter={(d: string) => formatDate(d, false)} tick={{ fill: ct.axis, fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                    <YAxis domain={[0, 100]} tick={{ fill: ct.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: ct.cursor }} content={<ChartTooltip labelFormatter={(d) => formatDate(d)} valueFormatter={formatPercent} names={{ rate: 'Davomat' }} />} />
                    <Bar dataKey="rate" radius={[6, 6, 2, 2]} maxBarSize={28} animationDuration={1000}>
                      {data.attendanceTrend.map((t, i) => (
                        <Cell key={i} fill={t.rate >= 80 ? '#10b981' : t.rate >= 60 ? '#ff5b1f' : '#f43f5e'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={Activity} title="Ma'lumot yetarli emas" className="py-6" />
              )
            ) : (
              <Skeleton className="h-full rounded-xl" />
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader
            title="Yaqin kunlar"
            subtitle="Keyingi 7 kun"
            action={
              <Link to="/schedule">
                <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                  Jadval
                </Button>
              </Link>
            }
          />
          <div className="space-y-1 p-3">
            {data?.upcomingClasses.length === 0 && <EmptyState icon={CalendarRange} title="Rejalashtirilgan mashg'ulot yo'q" className="py-8" />}
            {data?.upcomingClasses.map((c) => <ClassItem key={c.id} c={c} showDate />)}
          </div>
        </Card>

        <Card>
          <CardHeader title="Guruhlarim" />
          <div className="grid gap-2 p-4 sm:grid-cols-2">
            {data?.groups.map((g, i) => (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                className="relative overflow-hidden rounded-2xl border border-line p-4"
              >
                <span className="absolute -top-6 -right-6 size-20 rounded-full opacity-25 blur-xl" style={{ background: g.color }} />
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: g.color }} />
                  <span className="font-bold">{g.name}</span>
                </div>
                <div className="mt-2 font-display text-2xl font-semibold">{g.clientCount}</div>
                <div className="text-xs text-subtle">a'zo</div>
              </motion.div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
