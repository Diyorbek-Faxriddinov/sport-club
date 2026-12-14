import { CLIENT_STATUS_LABELS, PAYMENT_METHOD_LABELS, WEEKDAYS, WEEKDAYS_SHORT } from '@sportklub/shared';
import { Activity, Medal, Printer, Receipt, Trophy, UserPlus, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useReports } from '@/api/hooks';
import { ChartTooltip, useChartTheme } from '@/components/shared/ChartTooltip';
import { ExportMenu } from '@/components/shared/ExportMenu';
import { PageHeader } from '@/components/shared/PageHeader';
import { RangeFilter, rangeFromKey, type RangeValue } from '@/components/shared/RangeFilter';
import { StatCard } from '@/components/shared/StatCard';
import { METHOD_ICONS } from '@/components/shared/StatusBadges';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { ProgressBar } from '@/components/ui/Progress';
import { STATUS_COLORS } from '@/lib/colors';
import { cn } from '@/lib/cn';
import { exportTable } from '@/lib/export/download';
import type { ExportFormat } from '@/lib/export/exporters';
import { formatCompactMoney, formatDate, formatMoney, formatMonthLong, formatMonthShort, formatNumber, formatPercent } from '@/lib/format';
import { useCan } from '@/store/auth';

const METHOD_COLORS = { cash: '#10b981', card: '#6366f1', transfer: '#0ea5e9' } as const;

export default function ReportsPage() {
  const [range, setRange] = useState<RangeValue>(() => rangeFromKey('year'));
  const { data, isError, error, refetch, isFetching } = useReports({ from: range.from, to: range.to });
  const canClients = useCan('clients.view');
  const ct = useChartTheme();
  const axis = { tick: { fill: ct.axis, fontSize: 12 }, axisLine: false, tickLine: false } as const;

  const exportMonthly = (format: ExportFormat) => {
    if (!data) return;
    exportTable(
      format,
      {
        title: `Oylik hisobot: ${data.range.from} — ${data.range.to}`,
        header: ['Oy', "To'langan", 'Kutilmoqda', 'Yangi mijozlar'],
        rows: data.revenue.byMonth.map((m, i) => [formatMonthLong(m.month), m.paid, m.pending, data.clients.byMonth[i]?.count ?? 0]),
      },
      `hisobot_${data.range.from}_${data.range.to}`,
    );
  };

  return (
    <>
      <PageHeader
        title="Hisobotlar"
        description={data ? `${formatDate(data.range.from)} — ${formatDate(data.range.to)} davri` : 'Moliya, mijozlar va davomat tahlili'}
        actions={
          <>
            <Button variant="outline" icon={Printer} onClick={() => window.print()} className="no-print">
              Chop etish
            </Button>
            <ExportMenu onExport={exportMonthly} disabled={!data} />
          </>
        }
      />

      <div className="no-print mb-5">
        <RangeFilter value={range} onChange={setRange} presets={['month', 'prevMonth', 'quarter', 'year', 'all']} />
      </div>

      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} className="py-24" />
      ) : (
        <div className={cn('space-y-5 transition-opacity', isFetching && data && 'opacity-70')}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard index={0} label="Tushum" value={data?.revenue.total} format={formatCompactMoney} icon={Wallet} tone="emerald" footer={data && <span className="text-subtle">{formatNumber(data.revenue.count)} ta to'lov</span>} />
            <StatCard index={1} label="O'rtacha chek" value={data?.revenue.averageCheck} format={formatCompactMoney} icon={Receipt} tone="brand" footer={data && data.revenue.pending > 0 && <span className="text-subtle">Kutilmoqda: {formatCompactMoney(data.revenue.pending)}</span>} />
            <StatCard index={2} label="Yangi mijozlar" value={data?.clients.newInRange} icon={UserPlus} tone="indigo" footer={data && <span className="text-subtle">{data.memberships.soldInRange} ta abonement sotildi</span>} />
            <StatCard index={3} label="Davomat" value={data?.attendance.rate} format={formatPercent} icon={Activity} tone="amber" footer={data && <span className="text-subtle">{formatNumber(data.attendance.totalMarks)} ta belgi</span>} />
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <ChartCard title="Oylik tushum" subtitle="To'langan va kutilayotgan" className="xl:col-span-2" loading={!data}>
              {data && (
                <BarChart data={data.revenue.byMonth} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={ct.grid} strokeDasharray="4 4" />
                  <XAxis dataKey="month" tickFormatter={formatMonthShort} {...axis} />
                  <YAxis tickFormatter={formatCompactMoney} width={64} {...axis} />
                  <Tooltip cursor={{ fill: ct.cursor }} content={<ChartTooltip labelFormatter={formatMonthLong} valueFormatter={(v) => formatMoney(v)} names={{ paid: "To'langan", pending: 'Kutilmoqda' }} />} />
                  <Bar dataKey="paid" stackId="r" fill="#ff5b1f" maxBarSize={36} animationDuration={1000} />
                  <Bar dataKey="pending" stackId="r" fill="#fbbf24" radius={[6, 6, 0, 0]} maxBarSize={36} animationDuration={1000} />
                </BarChart>
              )}
            </ChartCard>

            <Card>
              <CardHeader title="Tariflar bo'yicha" subtitle="Tushum ulushi" />
              {!data ? (
                <Skeleton className="m-5 h-64 rounded-xl" />
              ) : data.revenue.byPlan.length === 0 ? (
                <EmptyState icon={Wallet} title="To'lov yo'q" className="py-10" />
              ) : (
                <>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={data.revenue.byPlan} dataKey="amount" nameKey="planName" innerRadius={52} outerRadius={78} paddingAngle={3} cornerRadius={5} stroke="none" animationDuration={1000}>
                          {data.revenue.byPlan.map((p) => (
                            <Cell key={p.planName} fill={p.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip valueFormatter={(v) => formatMoney(v)} />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-2.5 px-5 pb-5">
                    {data.revenue.byPlan.map((p) => (
                      <li key={p.planName} className="flex items-center gap-2.5 text-sm">
                        <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                        <span className="flex-1 truncate font-semibold">{p.planName}</span>
                        <span className="text-xs text-subtle">{p.count} ta</span>
                        <span className="w-20 text-right font-bold tabular-nums">{formatCompactMoney(p.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card className="p-5">
              <h3 className="text-[15px] font-bold">To'lov usullari</h3>
              <div className="mt-5 space-y-5">
                {!data && [0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}
                {data?.revenue.byMethod.map((m) => {
                  const Icon = METHOD_ICONS[m.method];
                  const share = data.revenue.total ? (m.amount / data.revenue.total) * 100 : 0;
                  return (
                    <div key={m.method}>
                      <div className="mb-2 flex items-center gap-2.5">
                        <span className="grid size-8 place-items-center rounded-lg" style={{ background: `${METHOD_COLORS[m.method]}22`, color: METHOD_COLORS[m.method] }}>
                          <Icon className="size-4" />
                        </span>
                        <span className="flex-1 text-sm font-semibold">{PAYMENT_METHOD_LABELS[m.method]}</span>
                        <span className="text-sm font-bold tabular-nums">{formatCompactMoney(m.amount)}</span>
                        <span className="w-10 text-right text-xs text-subtle">{Math.round(share)}%</span>
                      </div>
                      <ProgressBar value={share} color={METHOD_COLORS[m.method]} height="h-2" />
                    </div>
                  );
                })}
              </div>
            </Card>

            <ChartCard title="Yangi mijozlar" subtitle="Oylar kesimida" className="xl:col-span-2" loading={!data}>
              {data && (
                <AreaChart data={data.clients.byMonth} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rep-clients" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={ct.grid} strokeDasharray="4 4" />
                  <XAxis dataKey="month" tickFormatter={formatMonthShort} {...axis} />
                  <YAxis allowDecimals={false} {...axis} />
                  <Tooltip cursor={{ stroke: ct.grid, strokeWidth: 2 }} content={<ChartTooltip labelFormatter={formatMonthLong} names={{ count: 'Yangi mijozlar' }} />} />
                  <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.75} fill="url(#rep-clients)" animationDuration={1200} activeDot={{ r: 5, strokeWidth: 3, stroke: '#fff' }} />
                </AreaChart>
              )}
            </ChartCard>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <ChartCard title="Hafta kunlari bo'yicha davomat" subtitle="Keldi / kechikdi / kelmadi" className="xl:col-span-2" loading={!data}>
              {data && (
                <BarChart data={data.attendance.byWeekday} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={ct.grid} strokeDasharray="4 4" />
                  <XAxis dataKey="weekday" tickFormatter={(d: number) => WEEKDAYS_SHORT[d]!} {...axis} />
                  <YAxis allowDecimals={false} {...axis} />
                  <Tooltip
                    cursor={{ fill: ct.cursor }}
                    content={<ChartTooltip labelFormatter={(d) => WEEKDAYS[Number(d)]!} names={{ present: 'Keldi', late: 'Kechikdi', absent: 'Kelmadi' }} />}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={(v: string) => <span className="text-xs font-semibold text-muted">{({ present: 'Keldi', late: 'Kechikdi', absent: 'Kelmadi' } as Record<string, string>)[v]}</span>}
                  />
                  <Bar dataKey="present" stackId="a" fill={STATUS_COLORS.present} maxBarSize={42} />
                  <Bar dataKey="late" stackId="a" fill={STATUS_COLORS.late} maxBarSize={42} />
                  <Bar dataKey="absent" stackId="a" fill={STATUS_COLORS.absent} radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              )}
            </ChartCard>

            <Card className="p-5">
              <h3 className="text-[15px] font-bold">Guruhlar reytingi</h3>
              <p className="text-[13px] text-muted">Davomat foizi bo'yicha</p>
              <div className="mt-5 space-y-4">
                {!data && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-9" />)}
                {data?.attendance.byGroup.length === 0 && <EmptyState icon={Activity} title="Davomat yo'q" className="py-6" />}
                {data?.attendance.byGroup.map((g, i) => (
                  <motion.div key={g.groupName} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
                    <div className="mb-1.5 flex items-center gap-2 text-sm">
                      <span className="size-2.5 rounded-full" style={{ background: g.color }} />
                      <span className="flex-1 font-semibold">{g.groupName}</span>
                      <span className="text-xs text-subtle tabular-nums">
                        {g.present}/{g.total}
                      </span>
                      <span className="w-12 text-right font-bold tabular-nums">{formatPercent(g.rate)}</span>
                    </div>
                    <ProgressBar value={g.rate} color={g.color} height="h-2" />
                  </motion.div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <Card>
              <CardHeader
                title="Eng faol a'zolar"
                subtitle="Tashriflar soni bo'yicha"
                icon={
                  <div className="grid size-10 place-items-center rounded-xl bg-amber-500/14 text-amber-500">
                    <Trophy className="size-5" />
                  </div>
                }
              />
              <ol className="space-y-1 p-3">
                {!data && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 rounded-xl" />)}
                {data?.attendance.topClients.map((c, i) => {
                  const row = (
                    <>
                      <span className={cn('grid size-7 place-items-center rounded-lg text-xs font-bold', i === 0 ? 'bg-amber-400 text-white' : i === 1 ? 'bg-slate-400 text-white' : i === 2 ? 'bg-orange-700/80 text-white' : 'bg-surface-3 text-muted')}>
                        {i < 3 ? <Medal className="size-3.5" /> : i + 1}
                      </span>
                      <Avatar name={c.clientName} size="xs" />
                      <span className="flex-1 truncate text-sm font-bold">{c.clientName}</span>
                      <span className="text-sm font-bold tabular-nums">{c.visits}</span>
                      <span className="text-xs text-subtle">tashrif</span>
                    </>
                  );
                  return (
                    <motion.li key={c.clientId} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                      {canClients ? (
                        <Link to={`/clients/${c.clientId}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-surface-2">
                          {row}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 rounded-xl p-2">{row}</div>
                      )}
                    </motion.li>
                  );
                })}
              </ol>
            </Card>

            <Card className="p-5">
              <h3 className="text-[15px] font-bold">Mijozlar bazasi holati</h3>
              <p className="text-[13px] text-muted">Hozirgi holat · jami {data?.clients.total ?? '…'} ta</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {data?.clients.statusBreakdown.map((s, i) => (
                  <motion.div
                    key={s.status}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className="rounded-2xl border border-line p-4"
                    style={{ background: `linear-gradient(135deg, ${STATUS_COLORS[s.status]}14, transparent 70%)` }}
                  >
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-muted">
                      <span className="size-2.5 rounded-full" style={{ background: STATUS_COLORS[s.status] }} />
                      {CLIENT_STATUS_LABELS[s.status]}
                    </div>
                    <div className="mt-2 font-display text-2xl font-semibold">{s.count}</div>
                    <div className="text-xs text-subtle">{data.clients.total ? Math.round((s.count / data.clients.total) * 100) : 0}%</div>
                  </motion.div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function ChartCard({ title, subtitle, className, loading, children }: { title: string; subtitle?: string; className?: string; loading: boolean; children: ReactNode }) {
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} />
      <div className="h-72 px-2 pt-4 pb-3">
        {loading ? (
          <Skeleton className="h-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {children as ReactElement}
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
