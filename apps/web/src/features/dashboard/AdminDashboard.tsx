import type { ClientStatus } from '@sportklub/shared';
import { addDays, CLIENT_STATUS_LABELS, todayISO } from '@sportklub/shared';
import { Activity, ArrowRight, CalendarClock, CalendarDays, Hourglass, IdCard, Plus, Users, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDashboardSummary } from '@/api/hooks';
import { ChartTooltip, useChartTheme } from '@/components/shared/ChartTooltip';
import { ClassItem } from '@/components/shared/ClassItem';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { PaymentMethodLabel, PaymentStatusBadge } from '@/components/shared/StatusBadges';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { STATUS_COLORS } from '@/lib/colors';
import { formatCompactMoney, formatDate, formatDayTitle, formatMoney, formatMonthLong, formatMonthShort, formatNumber, formatPercent, greeting } from '@/lib/format';
import { useCan, useCurrentUser } from '@/store/auth';
import { ClientFormModal } from '../clients/ClientFormModal';
import { MembershipFormModal } from '../memberships/MembershipFormModal';
import { PaymentFormModal } from '../payments/PaymentFormModal';

export function AdminDashboard() {
  const user = useCurrentUser();
  const { data, isError, error, refetch } = useDashboardSummary();
  const canClients = useCan('clients.manage');
  const canSell = useCan('memberships.manage');
  const canPay = useCan('payments.manage');
  const canMark = useCan('attendance.mark');
  const [modal, setModal] = useState<'client' | 'membership' | 'payment' | null>(null);
  const [renew, setRenew] = useState<{ client: { id: number; fullName: string }; start: string } | null>(null);
  const ct = useChartTheme();

  if (isError) return <ErrorState error={error} onRetry={() => refetch()} className="py-24" />;

  const k = data?.kpis;
  const totalClients = data?.statusBreakdown.reduce((s, x) => s + x.count, 0) ?? 0;

  return (
    <>
      <PageHeader
        eyebrow={formatDayTitle(todayISO())}
        title={
          <>
            {greeting()}, <span className="text-gradient">{user.fullName.split(' ')[0]}</span>
          </>
        }
        description="Klubingizning bugungi holati bir qarashda."
        actions={
          <>
            {canClients && (
              <Button variant="outline" icon={Plus} onClick={() => setModal('client')}>
                Mijoz
              </Button>
            )}
            {canPay && (
              <Button variant={canSell ? 'outline' : 'primary'} icon={Wallet} onClick={() => setModal('payment')}>
                To'lov
              </Button>
            )}
            {canSell && (
              <Button icon={IdCard} onClick={() => setModal('membership')}>
                Abonement sotish
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Faol a'zolar"
          value={k?.activeMembers}
          format={formatNumber}
          icon={Users}
          tone="brand"
          delta={k && { value: k.activeMembersDelta, label: '30 kun oldinga nisbatan' }}
        />
        <StatCard
          index={1}
          label="Shu oy tushumi"
          value={k?.revenueMonth}
          format={formatCompactMoney}
          icon={Wallet}
          tone="emerald"
          delta={k && k.revenueMonthDeltaPct !== null ? { value: k.revenueMonthDeltaPct, suffix: '%', label: "o'tgan oyning shu davriga" } : null}
        />
        <StatCard
          index={2}
          label="Yangi mijozlar"
          value={k?.newClientsMonth}
          icon={Plus}
          tone="indigo"
          delta={k && { value: k.newClientsDelta, label: "o'tgan oyning shu davriga" }}
        />
        <StatCard
          index={3}
          label="Davomat (30 kun)"
          value={k?.attendanceRate30d}
          format={formatPercent}
          icon={Activity}
          tone="amber"
          footer={k && k.pendingCount > 0 && <span className="text-subtle">· Kutilayotgan to'lovlar: <b className="text-amber-600 dark:text-amber-400">{formatCompactMoney(k.pendingAmount)}</b></span>}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        {/* Tushum dinamikasi */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="Tushum dinamikasi"
            subtitle="So'nggi 6 oy, to'langan va kutilayotgan"
            action={
              <Link to="/reports">
                <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                  Hisobotlar
                </Button>
              </Link>
            }
          />
          <div className="h-72 px-2 pt-4 pb-3">
            {data ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.revenueTrend} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dash-paid" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ff5b1f" stopOpacity={0.38} />
                      <stop offset="100%" stopColor="#ff5b1f" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={ct.grid} strokeDasharray="4 4" />
                  <XAxis dataKey="month" tickFormatter={formatMonthShort} tick={{ fill: ct.axis, fontSize: 12 }} axisLine={false} tickLine={false} dy={6} />
                  <YAxis tickFormatter={formatCompactMoney} tick={{ fill: ct.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
                  <Tooltip
                    cursor={{ stroke: ct.grid, strokeWidth: 2 }}
                    content={<ChartTooltip labelFormatter={formatMonthLong} valueFormatter={(v) => formatMoney(v)} names={{ paid: "To'langan", pending: 'Kutilmoqda' }} />}
                  />
                  <Area type="monotone" dataKey="paid" stroke="#ff5b1f" strokeWidth={2.75} fill="url(#dash-paid)" animationDuration={1300} activeDot={{ r: 5, strokeWidth: 3, stroke: '#fff' }} />
                  <Area type="monotone" dataKey="pending" stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 5" fill="transparent" animationDuration={1300} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <Skeleton className="h-full rounded-xl" />
            )}
          </div>
        </Card>

        {/* Mijozlar holati */}
        <Card>
          <CardHeader title="Mijozlar holati" subtitle="Abonement bo'yicha taqsimot" />
          <div className="relative h-52">
            {data && (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.statusBreakdown.filter((s) => s.count > 0)}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={62}
                      outerRadius={86}
                      paddingAngle={3}
                      cornerRadius={6}
                      stroke="none"
                      animationDuration={1100}
                    >
                      {data.statusBreakdown
                        .filter((s) => s.count > 0)
                        .map((s) => (
                          <Cell key={s.status} fill={STATUS_COLORS[s.status]} />
                        ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip names={CLIENT_STATUS_LABELS} />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <div className="text-center">
                    <div className="font-display text-2xl font-semibold">{totalClients}</div>
                    <div className="text-xs text-subtle">mijoz</div>
                  </div>
                </div>
              </>
            )}
          </div>
          <ul className="space-y-2 px-5 pb-5">
            {data?.statusBreakdown.map((s) => (
              <li key={s.status} className="flex items-center gap-2.5 text-sm">
                <span className="size-2.5 rounded-full" style={{ background: STATUS_COLORS[s.status as ClientStatus] }} />
                <span className="flex-1 text-muted">{CLIENT_STATUS_LABELS[s.status]}</span>
                <span className="font-bold tabular-nums">{s.count}</span>
                <span className="w-10 text-right text-xs text-subtle tabular-nums">{totalClients ? Math.round((s.count / totalClients) * 100) : 0}%</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {/* Bugungi mashg'ulotlar */}
        <Card>
          <CardHeader
            title="Bugungi mashg'ulotlar"
            subtitle={data ? `${data.todayClasses.length} ta mashg'ulot` : undefined}
            icon={
              <div className="grid size-10 place-items-center rounded-xl bg-indigo-500/12 text-indigo-500">
                <CalendarDays className="size-5" />
              </div>
            }
            action={
              <Link to="/schedule">
                <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                  Jadval
                </Button>
              </Link>
            }
          />
          <div className="space-y-1 p-3">
            {!data && [0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
            {data?.todayClasses.length === 0 && <EmptyState icon={CalendarDays} title="Bugun mashg'ulot yo'q" description="Dam olish kuni yoki jadval hali tuzilmagan." className="py-8" />}
            {data?.todayClasses.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                <ClassItem
                  c={c}
                  action={
                    canMark && (
                      <Link to={`/attendance?class=${c.id}&date=${c.date}`} className="opacity-0 transition-opacity group-hover:opacity-100">
                        <Button size="sm" variant="outline">
                          Davomat
                        </Button>
                      </Link>
                    )
                  }
                />
              </motion.div>
            ))}
          </div>
        </Card>

        {/* Tugayotgan abonementlar */}
        <Card>
          <CardHeader
            title="Tugayotgan abonementlar"
            subtitle="Keyingi 7 kun ichida — uzaytirishni taklif qiling"
            icon={
              <div className="grid size-10 place-items-center rounded-xl bg-rose-500/12 text-rose-500">
                <Hourglass className="size-5" />
              </div>
            }
          />
          <div className="space-y-1 p-3">
            {!data && [0, 1, 2].map((i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}
            {data?.expiringSoon.length === 0 && <EmptyState icon={CalendarClock} title="Hammasi joyida" description="Yaqin kunlarda tugaydigan abonement yo'q." className="py-8" />}
            {data?.expiringSoon.map((m, i) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                className="group flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-surface-2"
              >
                <Avatar name={m.clientName} />
                <Link to={`/clients/${m.clientId}`} className="min-w-0 flex-1">
                  <div className="truncate font-bold group-hover:text-brand-500">{m.clientName}</div>
                  <div className="text-xs text-subtle">
                    {m.planName} · {formatDate(m.endDate)} gacha
                  </div>
                </Link>
                <Badge tone={m.daysLeft <= 2 ? 'danger' : 'warning'}>{m.daysLeft} kun</Badge>
                {canSell && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="hidden sm:inline-flex"
                    onClick={() => setRenew({ client: { id: m.clientId, fullName: m.clientName }, start: addDays(m.endDate, 1) })}
                  >
                    Uzaytirish
                  </Button>
                )}
              </motion.div>
            ))}
          </div>
        </Card>
      </div>

      {/* So'nggi to'lovlar */}
      <Card className="mt-5">
        <CardHeader
          title="So'nggi to'lovlar"
          action={
            <Link to="/payments">
              <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                Barchasi
              </Button>
            </Link>
          }
        />
        <div className="grid gap-1 p-3 sm:grid-cols-2 xl:grid-cols-3">
          {!data && [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
          {data?.recentPayments.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.04 }} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-surface-2">
              <Avatar name={p.clientName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{p.clientName}</div>
                <div className="flex items-center gap-2">
                  <PaymentMethodLabel method={p.method} />
                  <span className="text-xs text-subtle">· {formatDate(p.paidOn, false)}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold tabular-nums">{formatCompactMoney(p.amount)}</div>
                <PaymentStatusBadge status={p.status} />
              </div>
            </motion.div>
          ))}
        </div>
      </Card>

      <ClientFormModal open={modal === 'client'} onClose={() => setModal(null)} />
      <MembershipFormModal open={modal === 'membership'} onClose={() => setModal(null)} />
      <PaymentFormModal open={modal === 'payment'} onClose={() => setModal(null)} />
      <MembershipFormModal open={!!renew} onClose={() => setRenew(null)} client={renew?.client} defaultStart={renew?.start} />
    </>
  );
}
