import type { Membership, MembershipStatus } from '@sportklub/shared';
import { IdCard, Infinity as InfinityIcon, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMemberships, usePlans, useRemoveMembership } from '@/api/hooks';
import { MembershipMeter } from '@/components/shared/MembershipMeter';
import { PageHeader } from '@/components/shared/PageHeader';
import { ClientStatusBadge } from '@/components/shared/StatusBadges';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/Controls';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { ProgressBar } from '@/components/ui/Progress';
import { Segmented } from '@/components/ui/Segmented';
import { cn } from '@/lib/cn';
import { formatCompactMoney, formatDate, formatMoney } from '@/lib/format';
import { useCan } from '@/store/auth';
import { confirm } from '@/store/confirm';
import { MembershipFormModal } from './MembershipFormModal';

const PAGE_SIZE = 12;

export default function MembershipsPage() {
  const navigate = useNavigate();
  const canSell = useCan('memberships.manage');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<MembershipStatus | 'all'>('all');
  const [planId, setPlanId] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const plans = usePlans();
  const remove = useRemoveMembership();
  const list = useMemberships({ search, status: status === 'all' ? undefined : status, planId, page, pageSize: PAGE_SIZE });

  const columns: Column<Membership>[] = [
    {
      key: 'client',
      header: 'Mijoz',
      cell: (m) => (
        <div className="flex items-center gap-3">
          <Avatar name={m.clientName} size="sm" />
          <span className="font-bold group-hover:text-brand-500">{m.clientName}</span>
        </div>
      ),
    },
    {
      key: 'plan',
      header: 'Tarif',
      cell: (m) => (
        <span className="inline-flex items-center gap-2 font-semibold">
          <span className="size-2.5 rounded-full" style={{ background: m.planColor }} />
          {m.planName}
        </span>
      ),
    },
    { key: 'period', header: 'Davr', cell: (m) => <span className="text-[13px] whitespace-nowrap">{formatDate(m.startDate)} — {formatDate(m.endDate)}</span> },
    { key: 'left', header: 'Qoldi', cell: (m) => <MembershipMeter m={m} className="max-w-40" /> },
    {
      key: 'paid',
      header: "To'lov",
      cell: (m) => (
        <div className="min-w-32">
          <div className="text-[13px] tabular-nums">
            <span className="font-bold">{formatCompactMoney(m.paidAmount)}</span>
            <span className="text-subtle"> / {formatCompactMoney(m.price)}</span>
          </div>
          <ProgressBar value={m.price ? (m.paidAmount / m.price) * 100 : 100} color={m.paidAmount >= m.price ? '#10b981' : '#f59e0b'} className="mt-1.5" />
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
                onClick={async (e) => {
                  e.stopPropagation();
                  if (await confirm({ title: "Abonementni o'chirasizmi?", description: `${m.clientName} — ${m.planName}`, confirmText: "O'chirish" })) remove.mutate(m.id);
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title="Abonementlar"
        description="Sotilgan abonementlar, muddatlar va to'lov holati."
        actions={
          canSell && (
            <Button icon={Plus} onClick={() => setOpen(true)}>
              Abonement sotish
            </Button>
          )
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {plans.isLoading && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        {plans.data?.map((p, i) => {
          const selected = planId === p.id;
          return (
            <motion.button
              key={p.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ y: -3 }}
              onClick={() => {
                setPlanId(selected ? undefined : p.id);
                setPage(1);
              }}
              className={cn('card relative overflow-hidden p-4 text-left transition-shadow', selected && 'ring-2 ring-brand-500', !p.isActive && 'opacity-60')}
            >
              <span className="absolute -top-8 -right-8 size-24 rounded-full opacity-25 blur-2xl" style={{ background: p.color }} />
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold">
                  <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                  {p.name}
                </span>
                <span className="text-xs text-subtle">
                  {p.durationDays} kun · {p.visitLimit ? `${p.visitLimit} marta` : <InfinityIcon className="inline size-3.5" />}
                </span>
              </div>
              <div className="mt-3 font-display text-xl font-semibold">{formatMoney(p.price)}</div>
              <div className="mt-1 text-xs text-muted">
                <b className="text-ink">{p.activeCount}</b> faol · {p.soldCount} ta sotilgan
              </div>
            </motion.button>
          );
        })}
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Mijoz ismi…"
            className="lg:w-72"
          />
          <Segmented
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'Barchasi' },
              { value: 'active', label: 'Faol' },
              { value: 'upcoming', label: 'Boshlanmagan' },
              { value: 'expired', label: 'Tugagan' },
            ]}
          />
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.items}
          loading={list.isFetching}
          rowKey={(m) => m.id}
          onRowClick={(m) => navigate(`/clients/${m.clientId}`)}
          mobileCard={(m) => (
            <div className="flex items-center gap-3">
              <span className="h-12 w-1 rounded-full" style={{ background: m.planColor }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-bold">{m.clientName}</span>
                  <ClientStatusBadge status={m.status} />
                </div>
                <div className="mt-0.5 text-xs text-subtle">
                  {m.planName} · {formatDate(m.startDate)} — {formatDate(m.endDate)}
                </div>
              </div>
            </div>
          )}
          empty={<EmptyState icon={IdCard} title="Abonement topilmadi" description="Filtrlarni o'zgartiring yoki yangi abonement soting." />}
        />
        {list.data && <Pagination page={list.data.page} pageSize={PAGE_SIZE} total={list.data.total} onChange={setPage} />}
      </Card>

      <MembershipFormModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
