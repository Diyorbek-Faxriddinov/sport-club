import type { Payment, PaymentMethod, PaymentStatus } from '@sportklub/shared';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from '@sportklub/shared';
import { CircleCheck, Clock, FilterX, Hash, Plus, Receipt, Trash2, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '@/api';
import { useMarkPaid, usePayments, useRemovePayment } from '@/api/hooks';
import { ExportMenu } from '@/components/shared/ExportMenu';
import { PageHeader } from '@/components/shared/PageHeader';
import { RangeFilter, rangeFromKey, type RangeValue } from '@/components/shared/RangeFilter';
import { StatCard } from '@/components/shared/StatCard';
import { PaymentMethodLabel, PaymentStatusBadge } from '@/components/shared/StatusBadges';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/Controls';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Input';
import { Segmented } from '@/components/ui/Segmented';
import { exportTable } from '@/lib/export/download';
import type { ExportFormat } from '@/lib/export/exporters';
import { formatCompactMoney, formatDate, formatMoney, formatNumber } from '@/lib/format';
import { useCan } from '@/store/auth';
import { confirm } from '@/store/confirm';
import { PaymentFormModal } from './PaymentFormModal';

const PAGE_SIZE = 15;

export default function PaymentsPage() {
  const canManage = useCan('payments.manage');
  const canClients = useCan('clients.view');
  const [range, setRange] = useState<RangeValue>(() => rangeFromKey('month'));
  const [status, setStatus] = useState<PaymentStatus | 'all'>('all');
  const [method, setMethod] = useState<PaymentMethod | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const markPaid = useMarkPaid();
  const remove = useRemovePayment();

  const query = { from: range.from, to: range.to, status: status === 'all' ? undefined : status, method: method || undefined, search, page, pageSize: PAGE_SIZE };
  const list = usePayments(query);
  const totals = list.data?.totals;
  const reset = <V,>(fn: (v: V) => void) => (v: V) => {
    fn(v);
    setPage(1);
  };

  const exportPayments = async (format: ExportFormat) => {
    setExporting(true);
    try {
      const all = await api.payments.list({ ...query, page: 1, pageSize: 100_000 });
      exportTable(
        format,
        {
          title: `To'lovlar: ${range.from ?? 'boshidan'} — ${range.to ?? 'hozirgacha'}`,
          header: ['Sana', 'Mijoz', 'Abonement', 'Usul', 'Summa', 'Holat', 'Qabul qildi', 'Izoh'],
          rows: all.items.map((p) => [p.paidOn, p.clientName, p.planName, PAYMENT_METHOD_LABELS[p.method], p.amount, PAYMENT_STATUS_LABELS[p.status], p.createdByName, p.note]),
        },
        `tolovlar_${range.from ?? 'boshidan'}_${range.to ?? 'hozirgacha'}`,
      );
    } finally {
      setExporting(false);
    }
  };

  const columns: Column<Payment>[] = [
    { key: 'date', header: 'Sana', cell: (p) => <span className="font-semibold whitespace-nowrap">{formatDate(p.paidOn)}</span> },
    {
      key: 'client',
      header: 'Mijoz',
      cell: (p) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={p.clientName} size="xs" />
          {canClients ? (
            <Link to={`/clients/${p.clientId}`} className="font-bold hover:text-brand-500">
              {p.clientName}
            </Link>
          ) : (
            <span className="font-bold">{p.clientName}</span>
          )}
        </div>
      ),
    },
    { key: 'plan', header: 'Abonement', cell: (p) => <span className="text-[13px] text-muted">{p.planName ?? '—'}</span> },
    { key: 'method', header: 'Usul', cell: (p) => <PaymentMethodLabel method={p.method} /> },
    { key: 'by', header: 'Qabul qildi', cell: (p) => <span className="text-[13px] text-muted">{p.createdByName ?? '—'}</span> },
    { key: 'amount', header: 'Summa', align: 'right', cell: (p) => <span className="font-bold tabular-nums">{formatMoney(p.amount)}</span> },
    { key: 'status', header: 'Holat', cell: (p) => <PaymentStatusBadge status={p.status} /> },
    ...(canManage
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
                    if (await confirm({ title: "To'lovni o'chirasizmi?", description: `${p.clientName} — ${formatMoney(p.amount)} (${formatDate(p.paidOn)})`, confirmText: "O'chirish" }))
                      remove.mutate(p.id);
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

  return (
    <>
      <PageHeader
        title="To'lovlar"
        description="Kassa tushumlari, qarzdorlik va to'lov usullari."
        actions={
          <>
            <ExportMenu onExport={exportPayments} loading={exporting} />
            {canManage && (
              <Button icon={Plus} onClick={() => setOpen(true)}>
                To'lov qabul qilish
              </Button>
            )}
          </>
        }
      />

      <div className="mb-5">
        <RangeFilter value={range} onChange={reset(setRange)} />
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label="Tushum (to'langan)" value={totals?.paid} format={formatCompactMoney} icon={Wallet} tone="emerald" />
        <StatCard index={1} label="Kutilayotgan" value={totals?.pending} format={formatCompactMoney} icon={Clock} tone="amber" />
        <StatCard index={2} label="Tranzaksiyalar" value={totals?.count} format={formatNumber} icon={Hash} tone="indigo" />
        <StatCard
          index={3}
          label="O'rtacha chek"
          value={totals ? (totals.count ? Math.round((totals.paid + totals.pending) / totals.count) : 0) : undefined}
          format={formatCompactMoney}
          icon={Receipt}
          tone="brand"
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput value={search} onChange={reset(setSearch)} placeholder="Mijoz ismi…" className="lg:w-72" />
          <Segmented
            value={status}
            onChange={reset(setStatus)}
            options={[
              { value: 'all', label: 'Barchasi' },
              { value: 'paid', label: "To'langan" },
              { value: 'pending', label: 'Kutilmoqda' },
            ]}
          />
          <Select value={method} onChange={(e) => reset(setMethod)(e.target.value as PaymentMethod | '')} className="h-10 lg:ml-auto lg:w-44" aria-label="To'lov usuli">
            <option value="">Barcha usullar</option>
            {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.items}
          loading={list.isFetching}
          rowKey={(p) => p.id}
          mobileCard={(p) => (
            <div className="flex items-center gap-3">
              <Avatar name={p.clientName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{p.clientName}</div>
                <div className="text-xs text-subtle">
                  {formatDate(p.paidOn)} · {PAYMENT_METHOD_LABELS[p.method]}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold tabular-nums">{formatCompactMoney(p.amount)}</div>
                <PaymentStatusBadge status={p.status} />
              </div>
            </div>
          )}
          empty={
            <EmptyState
              icon={Wallet}
              title="To'lovlar topilmadi"
              description="Tanlangan davr yoki filtrlar bo'yicha yozuv yo'q."
              action={
                <Button
                  variant="outline"
                  icon={FilterX}
                  onClick={() => {
                    setSearch('');
                    setStatus('all');
                    setMethod('');
                    setRange(rangeFromKey('all'));
                    setPage(1);
                  }}
                >
                  Filtrlarni tozalash
                </Button>
              }
            />
          }
        />
        {list.data && <Pagination page={list.data.page} pageSize={PAGE_SIZE} total={list.data.total} onChange={setPage} />}
      </Card>

      <PaymentFormModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
