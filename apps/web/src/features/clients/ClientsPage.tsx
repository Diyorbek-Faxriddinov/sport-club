import type { Client, ClientStatus } from '@sportklub/shared';
import { CLIENT_STATUS_LABELS, GENDER_LABELS } from '@sportklub/shared';
import { FilterX, Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api } from '@/api';
import { useClients, useGroups } from '@/api/hooks';
import { ExportMenu } from '@/components/shared/ExportMenu';
import { MembershipMeter } from '@/components/shared/MembershipMeter';
import { PageHeader } from '@/components/shared/PageHeader';
import { ClientStatusBadge } from '@/components/shared/StatusBadges';
import { Avatar } from '@/components/ui/Avatar';
import { ColorTag } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/Controls';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Input';
import { Segmented } from '@/components/ui/Segmented';
import { exportTable } from '@/lib/export/download';
import type { ExportFormat } from '@/lib/export/exporters';
import { formatDate, formatMoney } from '@/lib/format';
import { useCan } from '@/store/auth';
import { ClientFormModal } from './ClientFormModal';

type StatusFilter = ClientStatus | 'all';
const PAGE_SIZE = 12;

export default function ClientsPage() {
  const navigate = useNavigate();
  const canManage = useCan('clients.manage');
  const [params, setParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const search = params.get('q') ?? '';
  const status = (params.get('status') as StatusFilter | null) ?? 'all';
  const groupId = Number(params.get('group')) || undefined;
  const sort = params.get('sort') === 'recent' ? 'recent' : 'name';
  const page = Number(params.get('page')) || 1;
  const filtered = !!search || status !== 'all' || !!groupId;

  const update = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '' || v === 'all') next.delete(k);
      else next.set(k, String(v));
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  const query = { search, status: status === 'all' ? undefined : status, groupId, sort, page, pageSize: PAGE_SIZE } as const;
  const clients = useClients(query);
  const groups = useGroups();

  const exportClients = async (format: ExportFormat) => {
    setExporting(true);
    try {
      const all = await api.clients.list({ ...query, page: 1, pageSize: 10_000 });
      const header = ['Ism familiya', 'Telefon', 'Jinsi', 'Guruh', 'Holat', 'Abonement', 'Tugash sanasi', 'Qarz', "Ro'yxatdan o'tgan"];
      const rows = all.items.map((c) => [
          c.fullName,
          c.phone,
          c.gender ? GENDER_LABELS[c.gender] : '',
          c.groupName,
          CLIENT_STATUS_LABELS[c.status],
          c.currentMembership?.planName,
          c.currentMembership?.endDate,
          c.debt || '',
          c.createdAt.slice(0, 10),
        ]);
      exportTable(format, { title: 'Mijozlar', header, rows }, 'mijozlar');
    } finally {
      setExporting(false);
    }
  };

  const columns: Column<Client>[] = [
    {
      key: 'name',
      header: 'Mijoz',
      cell: (c) => (
        <div className="flex items-center gap-3">
          <Avatar name={c.fullName} />
          <div className="min-w-0">
            <div className="truncate font-bold transition-colors group-hover:text-brand-500">{c.fullName}</div>
            <div className="text-xs text-subtle tabular-nums">{c.phone}</div>
          </div>
        </div>
      ),
    },
    { key: 'group', header: 'Guruh', cell: (c) => (c.groupName ? <ColorTag color={c.groupColor}>{c.groupName}</ColorTag> : <span className="text-subtle">—</span>) },
    { key: 'membership', header: 'Abonement', cell: (c) => <MembershipMeter m={c.currentMembership} className="max-w-48" /> },
    { key: 'status', header: 'Holat', cell: (c) => <ClientStatusBadge status={c.status} /> },
    {
      key: 'debt',
      header: 'Qarz',
      align: 'right',
      cell: (c) => (c.debt ? <span className="font-bold text-rose-500 tabular-nums">{formatMoney(c.debt)}</span> : <span className="text-subtle">—</span>),
    },
    { key: 'created', header: "Qo'shilgan", align: 'right', cell: (c) => <span className="text-[13px] text-muted">{formatDate(c.createdAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        title="Mijozlar"
        description={clients.data ? `Jami ${clients.data.total} ta mijoz topildi` : 'Klub a\'zolari ro\'yxati'}
        actions={
          <>
            <ExportMenu onExport={exportClients} loading={exporting} />
            {canManage && (
              <Button icon={Plus} onClick={() => setCreateOpen(true)}>
                Yangi mijoz
              </Button>
            )}
          </>
        }
      />

      <Card className="overflow-visible">
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <SearchInput value={search} onChange={(v) => update({ q: v })} placeholder="Ism yoki telefon raqami…" className="xl:w-80" />
          <Segmented
            value={status}
            onChange={(v) => update({ status: v })}
            aria-label="Holat"
            options={[
              { value: 'all', label: 'Barchasi' },
              { value: 'active', label: 'Faol' },
              { value: 'upcoming', label: 'Boshlanmagan' },
              { value: 'expired', label: 'Tugagan' },
              { value: 'none', label: 'Abonementsiz' },
            ]}
          />
          <div className="flex gap-2 xl:ml-auto">
            <Select value={groupId ?? ''} onChange={(e) => update({ group: e.target.value })} className="h-10 min-w-40" aria-label="Guruh">
              <option value="">Barcha guruhlar</option>
              {groups.data?.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
            <Select value={sort} onChange={(e) => update({ sort: e.target.value === 'name' ? undefined : e.target.value })} className="h-10 min-w-36" aria-label="Saralash">
              <option value="name">A–Z</option>
              <option value="recent">Eng yangi</option>
            </Select>
          </div>
        </div>

        {clients.isError ? (
          <ErrorState error={clients.error} onRetry={() => clients.refetch()} />
        ) : (
          <DataTable
            columns={columns}
            rows={clients.data?.items}
            loading={clients.isFetching}
            rowKey={(c) => c.id}
            onRowClick={(c) => navigate(`/clients/${c.id}`)}
            mobileCard={(c) => (
              <div className="flex items-center gap-3">
                <Avatar name={c.fullName} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-bold">{c.fullName}</span>
                    <ClientStatusBadge status={c.status} />
                  </div>
                  <div className="mt-0.5 text-xs text-subtle">
                    {c.phone}
                    {c.groupName && ` · ${c.groupName}`}
                  </div>
                  {c.currentMembership && <MembershipMeter m={c.currentMembership} className="mt-2" />}
                </div>
              </div>
            )}
            empty={
              <EmptyState
                icon={Users}
                title="Mijoz topilmadi"
                description={filtered ? "Tanlangan filtrlar bo'yicha mijoz yo'q." : "Birinchi mijozni qo'shing va klubingizni boshqarishni boshlang."}
                action={
                  // Nilsen H3: foydalanuvchi bir bosishda boshlang'ich holatga qaytadi
                  filtered ? (
                    <Button variant="outline" icon={FilterX} onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                      Filtrlarni tozalash
                    </Button>
                  ) : canManage ? (
                    <Button icon={Plus} onClick={() => setCreateOpen(true)}>
                      Yangi mijoz
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        )}
        {clients.data && <Pagination page={clients.data.page} pageSize={PAGE_SIZE} total={clients.data.total} onChange={(p) => update({ page: p })} />}
      </Card>

      <ClientFormModal open={createOpen} onClose={() => setCreateOpen(false)} onSaved={(c) => navigate(`/clients/${c.id}`)} />
    </>
  );
}
