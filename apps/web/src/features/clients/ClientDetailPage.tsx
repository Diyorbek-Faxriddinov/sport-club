import type { AttendanceRecord, Membership, Payment } from '@sportklub/shared';
import { addDays, diffDays, GENDER_LABELS, todayISO } from '@sportklub/shared';
import {
  Activity,
  ArrowLeft,
  CalendarCheck,
  CalendarDays,
  CircleCheck,
  ClipboardCheck,
  IdCard,
  Pencil,
  Percent,
  Phone,
  Receipt,
  StickyNote,
  Trash2,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useClient, useMarkPaid, useRemoveClient, useRemoveMembership, useRemovePayment } from '@/api/hooks';
import { PageLoader } from '@/components/layout/AppShell';
import { StatCard } from '@/components/shared/StatCard';
import { AttendanceBadge, ClientStatusBadge, PaymentMethodLabel, PaymentStatusBadge } from '@/components/shared/StatusBadges';
import { Avatar } from '@/components/ui/Avatar';
import { ColorTag } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { BannerDecor } from '@/components/ui/Decor';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { ProgressBar, ProgressRing } from '@/components/ui/Progress';
import { Tabs } from '@/components/ui/Segmented';
import { alpha } from '@/lib/colors';
import { formatCompactMoney, formatDate, formatMoney, formatPercent, formatRelativeDay } from '@/lib/format';
import { useCan } from '@/store/auth';
import { confirm } from '@/store/confirm';
import { MembershipFormModal } from '../memberships/MembershipFormModal';
import { PaymentFormModal } from '../payments/PaymentFormModal';
import { ClientFormModal } from './ClientFormModal';

type Tab = 'memberships' | 'payments' | 'attendance';

export default function ClientDetailPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: c, isLoading, isError, error, refetch } = useClient(id);
  const [tab, setTab] = useState<Tab>('memberships');
  const [modal, setModal] = useState<'edit' | 'membership' | 'payment' | null>(null);
  const canManage = useCan('clients.manage');
  const canSell = useCan('memberships.manage');
  const canPay = useCan('payments.manage');
  const removeClient = useRemoveClient();
  const removeMembership = useRemoveMembership();
  const removePayment = useRemovePayment();
  const markPaid = useMarkPaid();
  // Modallar uchun barqaror havola — qayta yuklashda forma tozalanib ketmasin
  const brief = useMemo(() => (c ? { id: c.id, fullName: c.fullName } : null), [c?.id, c?.fullName]);

  if (isLoading) return <PageLoader />;
  if (isError || !c) return <ErrorState error={error} onRetry={() => refetch()} className="py-24" />;

  const today = todayISO();
  const cur = c.memberships.find((m) => m.id === c.currentMembership?.id) ?? null;
  const lastEnd = c.memberships.reduce((max, m) => (m.endDate > max ? m.endDate : max), '');
  const nextStart = lastEnd >= today ? addDays(lastEnd, 1) : today;
  const banner = c.groupColor ?? '#ff5b1f';
  const age = c.birthDate ? Math.floor(diffDays(today, c.birthDate) / 365.25) : null;

  const onDelete = async () => {
    if (await confirm({ title: "Mijozni o'chirasizmi?", description: `${c.fullName} va uning abonement/davomat tarixi o'chiriladi. Bu amalni qaytarib bo'lmaydi.`, confirmText: "O'chirish" }))
      removeClient.mutate(c.id, { onSuccess: () => navigate('/clients', { replace: true }) });
  };

  const membershipCols: Column<Membership>[] = [
    {
      key: 'plan',
      header: 'Tarif',
      cell: (m) => (
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-1 rounded-full" style={{ background: m.planColor }} />
          <div>
            <div className="font-bold whitespace-nowrap">{m.planName}</div>
            <div className="text-xs text-subtle">{m.totalDays} kun</div>
          </div>
        </div>
      ),
    },
    { key: 'period', header: 'Davr', cell: (m) => <span className="text-[13px]">{formatDate(m.startDate)} — {formatDate(m.endDate)}</span> },
    {
      key: 'visits',
      header: 'Tashriflar',
      cell: (m) => <span className="text-[13px] tabular-nums">{m.visitLimit ? `${m.visitsUsed} / ${m.visitLimit}` : m.visitsUsed}</span>,
    },
    {
      key: 'paid',
      header: "To'lov",
      cell: (m) => (
        <div className="text-[13px] tabular-nums">
          <span className="font-semibold">{formatMoney(m.paidAmount)}</span>
          <span className="text-subtle"> / {formatMoney(m.price, false)}</span>
        </div>
      ),
    },
    { key: 'status', header: 'Holat', cell: (m) => <ClientStatusBadge status={m.status} /> },
    ...(canSell
      ? [
          {
            key: 'actions',
            header: '',
            align: 'right' as const,
            cell: (m: Membership) => (
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="O'chirish"
                className="hover:text-rose-500"
                onClick={async () => {
                  if (await confirm({ title: "Abonementni o'chirasizmi?", description: `${m.planName} (${formatDate(m.startDate)} — ${formatDate(m.endDate)})`, confirmText: "O'chirish" }))
                    removeMembership.mutate(m.id);
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            ),
          },
        ]
      : []),
  ];

  const paymentCols: Column<Payment>[] = [
    { key: 'date', header: 'Sana', cell: (p) => <span className="text-[13px] font-semibold">{formatDate(p.paidOn)}</span> },
    { key: 'plan', header: 'Abonement', cell: (p) => <span className="text-[13px]">{p.planName ?? '—'}</span> },
    { key: 'method', header: 'Usul', cell: (p) => <PaymentMethodLabel method={p.method} /> },
    { key: 'amount', header: 'Summa', align: 'right', cell: (p) => <span className="font-bold tabular-nums">{formatMoney(p.amount)}</span> },
    { key: 'status', header: 'Holat', cell: (p) => <PaymentStatusBadge status={p.status} /> },
    ...(canPay
      ? [
          {
            key: 'actions',
            header: '',
            align: 'right' as const,
            cell: (p: Payment) => (
              <div className="flex justify-end gap-1">
                {p.status === 'pending' && (
                  <Button size="sm" variant="outline" icon={CircleCheck} onClick={() => markPaid.mutate(p.id)} loading={markPaid.isPending && markPaid.variables === p.id}>
                    To'landi
                  </Button>
                )}
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="O'chirish"
                  className="hover:text-rose-500"
                  onClick={async () => {
                    if (await confirm({ title: "To'lovni o'chirasizmi?", description: `${formatMoney(p.amount)} · ${formatDate(p.paidOn)}`, confirmText: "O'chirish" })) removePayment.mutate(p.id);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const attendanceCols: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Sana', cell: (a) => <span className="text-[13px] font-semibold">{formatDate(a.date)}</span> },
    { key: 'class', header: "Mashg'ulot", cell: (a) => <span className="text-[13px]">{a.classTitle} · {a.startTime}</span> },
    { key: 'status', header: 'Holat', cell: (a) => <AttendanceBadge status={a.status} /> },
    { key: 'by', header: 'Belgiladi', cell: (a) => <span className="text-[13px] text-muted">{a.markedByName ?? '—'}</span> },
  ];

  const counts = {
    present: c.attendance.filter((a) => a.status === 'present').length,
    late: c.attendance.filter((a) => a.status === 'late').length,
    absent: c.attendance.filter((a) => a.status === 'absent').length,
  };

  return (
    <>
      <Link to="/clients" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-ink">
        <ArrowLeft className="size-4" />
        Mijozlar
      </Link>

      {/* ── Profil ── */}
      <Card className="relative overflow-hidden">
        <div className="relative h-28 overflow-hidden sm:h-32" style={{ background: `linear-gradient(120deg, ${banner}, ${alpha(banner, 0.78)} 55%, ${alpha(banner, 0.5)})` }}>
          <BannerDecor />
        </div>
        <div className="flex flex-col gap-5 px-5 pb-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.4 }} className="relative z-10 -mt-12 w-fit">
              <Avatar name={c.fullName} size="xl" ring />
            </motion.div>
            <div className="min-w-0 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold tracking-tight">{c.fullName}</h1>
                <ClientStatusBadge status={c.status} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted">
                <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 font-semibold hover:text-brand-500">
                  <Phone className="size-3.5" />
                  {c.phone}
                </a>
                {c.groupName && <ColorTag color={c.groupColor}>{c.groupName}</ColorTag>}
                {c.gender && <span>{GENDER_LABELS[c.gender]}</span>}
                {age !== null && <span>{age} yosh</span>}
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" />
                  {formatDate(c.createdAt)} dan a'zo
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canSell && (
              <Button icon={IdCard} onClick={() => setModal('membership')}>
                Abonement
              </Button>
            )}
            {canPay && (
              <Button variant="success" icon={Wallet} onClick={() => setModal('payment')}>
                To'lov
              </Button>
            )}
            {canManage && (
              <>
                <Button variant="outline" icon={Pencil} onClick={() => setModal('edit')}>
                  Tahrirlash
                </Button>
                <Button variant="ghost" size="icon" aria-label="Mijozni o'chirish" className="hover:bg-rose-500/10 hover:text-rose-500" onClick={onDelete}>
                  <Trash2 className="size-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* ── Ko'rsatkichlar ── */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label="Jami to'langan" value={c.stats.totalPaid} format={formatCompactMoney} icon={Receipt} tone="emerald" />
        <StatCard index={1} label="Tashriflar (30 kun)" value={c.stats.visits30d} icon={Activity} tone="brand" />
        <StatCard index={2} label="Davomat ko'rsatkichi" value={c.stats.attendanceRate} format={formatPercent} icon={Percent} tone="indigo" />
        <StatCard index={3} label="Qarzdorlik" value={c.debt} format={formatCompactMoney} icon={TriangleAlert} tone={c.debt ? 'rose' : 'sky'} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[360px_1fr]">
        {/* ── Joriy abonement ── */}
        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="text-[15px] font-bold">Joriy abonement</h3>
            {cur ? (
              <div className="mt-4 flex items-center gap-5">
                <ProgressRing value={cur.status === 'active' ? cur.daysLeft / cur.totalDays : cur.status === 'upcoming' ? 1 : 0} size={116} stroke={11} color={cur.status === 'expired' ? '#94a3b8' : undefined}>
                  <div className="text-center">
                    <div className="font-display text-2xl leading-none font-semibold">{cur.status === 'expired' ? 0 : cur.daysLeft}</div>
                    <div className="mt-1 text-[11px] font-semibold text-subtle">kun qoldi</div>
                  </div>
                </ProgressRing>
                <div className="min-w-0 space-y-1.5">
                  <div className="font-display text-lg font-semibold" style={{ color: cur.planColor }}>
                    {cur.planName}
                  </div>
                  <div className="text-[13px] text-muted">
                    {formatDate(cur.startDate)} — {formatDate(cur.endDate)}
                  </div>
                  <div className="text-xs text-subtle">
                    {cur.status === 'upcoming' ? `${formatRelativeDay(cur.startDate)} boshlanadi` : cur.status === 'expired' ? `${formatRelativeDay(cur.endDate)} tugagan` : `${formatRelativeDay(cur.endDate)} tugaydi`}
                  </div>
                  {cur.visitLimit && (
                    <div className="pt-1">
                      <div className="mb-1 flex justify-between text-xs font-semibold">
                        <span className="text-muted">Tashriflar</span>
                        <span className="tabular-nums">
                          {cur.visitsUsed} / {cur.visitLimit}
                        </span>
                      </div>
                      <ProgressBar value={(cur.visitsUsed / cur.visitLimit) * 100} color={cur.planColor} />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <EmptyState
                className="py-8"
                icon={IdCard}
                title="Abonement yo'q"
                description="Mijozga hali abonement rasmiylashtirilmagan."
                action={
                  canSell && (
                    <Button size="sm" icon={IdCard} onClick={() => setModal('membership')}>
                      Rasmiylashtirish
                    </Button>
                  )
                }
              />
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-[15px] font-bold">Davomat taqsimoti</h3>
            <div className="mt-4 space-y-3">
              {(
                [
                  ['present', 'Keldi', '#10b981'],
                  ['late', 'Kechikdi', '#f59e0b'],
                  ['absent', 'Kelmadi', '#f43f5e'],
                ] as const
              ).map(([k, label, color]) => (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-[13px]">
                    <span className="font-semibold text-muted">{label}</span>
                    <span className="font-bold tabular-nums">{counts[k]}</span>
                  </div>
                  <ProgressBar value={c.attendance.length ? (counts[k] / c.attendance.length) * 100 : 0} color={color} height="h-2" />
                </div>
              ))}
            </div>
          </Card>

          {c.note && (
            <Card className="flex gap-3 border-amber-500/30 bg-amber-500/5 p-5">
              <StickyNote className="size-5 shrink-0 text-amber-500" />
              <p className="text-sm text-ink/85">{c.note}</p>
            </Card>
          )}
        </div>

        {/* ── Tarix ── */}
        <Card>
          <CardHeader title="Tarix" subtitle="Abonementlar, to'lovlar va tashriflar" />
          <Tabs
            className="mt-3 px-3"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'memberships', label: 'Abonementlar', icon: IdCard, count: c.memberships.length },
              { value: 'payments', label: "To'lovlar", icon: Wallet, count: c.payments.length },
              { value: 'attendance', label: 'Davomat', icon: ClipboardCheck, count: c.attendance.length },
            ]}
          />
          <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            {tab === 'memberships' && (
              <DataTable columns={membershipCols} rows={c.memberships} rowKey={(m) => m.id} empty={<EmptyState icon={IdCard} title="Abonementlar yo'q" />} />
            )}
            {tab === 'payments' && <DataTable columns={paymentCols} rows={c.payments} rowKey={(p) => p.id} empty={<EmptyState icon={Wallet} title="To'lovlar yo'q" />} />}
            {tab === 'attendance' && (
              <DataTable columns={attendanceCols} rows={c.attendance} rowKey={(a) => a.id} empty={<EmptyState icon={CalendarCheck} title="Tashriflar qayd etilmagan" />} />
            )}
          </motion.div>
        </Card>
      </div>

      <ClientFormModal open={modal === 'edit'} onClose={() => setModal(null)} client={c} />
      <MembershipFormModal open={modal === 'membership'} onClose={() => setModal(null)} client={brief} defaultStart={nextStart} />
      <PaymentFormModal open={modal === 'payment'} onClose={() => setModal(null)} client={brief} membershipId={cur && cur.price > cur.paidAmount ? cur.id : null} />
    </>
  );
}
