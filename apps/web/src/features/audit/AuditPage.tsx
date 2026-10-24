import type { AuditAction, AuditEntity } from '@sportklub/shared';
import { AUDIT_ACTION_LABELS, AUDIT_ENTITY_LABELS } from '@sportklub/shared';
import { ClipboardCheck, History, LogIn, Pencil, Plus, Trash2, type LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useAudit } from '@/api/hooks';
import { PageHeader } from '@/components/shared/PageHeader';
import { RoleBadge } from '@/components/shared/StatusBadges';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/Controls';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { formatDateTime, formatTimeAgo } from '@/lib/format';

const ACTION_STYLE: Record<AuditAction, { icon: LucideIcon; cls: string }> = {
  login: { icon: LogIn, cls: 'bg-sky-500/12 text-sky-500' },
  create: { icon: Plus, cls: 'bg-emerald-500/12 text-emerald-500' },
  update: { icon: Pencil, cls: 'bg-amber-500/14 text-amber-500' },
  delete: { icon: Trash2, cls: 'bg-rose-500/12 text-rose-500' },
  attendance: { icon: ClipboardCheck, cls: 'bg-violet-500/12 text-violet-500' },
};

const PAGE_SIZE = 20;

export default function AuditPage() {
  const [search, setSearch] = useState('');
  const [entity, setEntity] = useState<AuditEntity | ''>('');
  const [action, setAction] = useState<AuditAction | ''>('');
  const [page, setPage] = useState(1);
  const list = useAudit({ search, entity: entity || undefined, action: action || undefined, page, pageSize: PAGE_SIZE });

  return (
    <>
      <PageHeader title="Audit jurnali" description="Tizimdagi barcha muhim amallar: kim, qachon va nima qildi." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Foydalanuvchi yoki tavsif…"
            className="md:w-80"
          />
          <div className="flex gap-2 md:ml-auto">
            <Select
              value={entity}
              onChange={(e) => {
                setEntity(e.target.value as AuditEntity | '');
                setPage(1);
              }}
              className="h-10 w-44"
              aria-label="Obyekt"
            >
              <option value="">Barcha obyektlar</option>
              {Object.entries(AUDIT_ENTITY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
            <Select
              value={action}
              onChange={(e) => {
                setAction(e.target.value as AuditAction | '');
                setPage(1);
              }}
              className="h-10 w-44"
              aria-label="Amal"
            >
              <option value="">Barcha amallar</option>
              {Object.entries(AUDIT_ACTION_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <ol className={cn('relative px-4 py-3 transition-opacity sm:px-6', list.isFetching && list.data && 'opacity-60')}>
          {!list.data && [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="my-3 h-14 rounded-xl" />)}
          {list.data?.items.length === 0 && <EmptyState icon={History} title="Yozuvlar topilmadi" />}
          {list.data?.items.map((a, i) => {
            const st = ACTION_STYLE[a.action];
            const last = i === list.data!.items.length - 1;
            return (
              <motion.li key={a.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.025, 0.3) }} className="relative flex gap-4 py-3">
                {!last && <span className="absolute top-12 bottom-0 left-[19px] w-px bg-line" />}
                <span className={cn('relative grid size-10 shrink-0 place-items-center rounded-xl', st.cls)}>
                  <st.icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-bold">{a.userName}</span>
                    {a.userRole && <RoleBadge role={a.userRole} />}
                    <span className="text-sm text-muted">
                      {AUDIT_ACTION_LABELS[a.action].toLowerCase()} · <Badge tone="neutral">{AUDIT_ENTITY_LABELS[a.entity]}</Badge>
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm text-ink/85">{a.summary}</p>
                </div>
                <time dateTime={a.at} title={formatDateTime(a.at)} className="shrink-0 pt-1 text-xs whitespace-nowrap text-subtle">
                  {formatTimeAgo(a.at)}
                </time>
              </motion.li>
            );
          })}
        </ol>
        {list.data && <Pagination page={list.data.page} pageSize={PAGE_SIZE} total={list.data.total} onChange={setPage} />}
      </Card>
    </>
  );
}
