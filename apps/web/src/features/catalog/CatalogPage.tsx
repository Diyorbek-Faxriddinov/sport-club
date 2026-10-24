import type { Group, Plan } from '@sportklub/shared';
import { CalendarClock, Infinity as InfinityIcon, Layers, Pencil, Plus, Tag, Trash2, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useGroups, usePlans, useRemoveGroup, useRemovePlan, useSavePlan } from '@/api/hooks';
import { PageHeader } from '@/components/shared/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { BannerDecor } from '@/components/ui/Decor';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { Tabs } from '@/components/ui/Segmented';
import { alpha } from '@/lib/colors';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/format';
import { confirm } from '@/store/confirm';
import { GroupFormModal, PlanFormModal } from './CatalogForms';

type Tab = 'plans' | 'groups';

export default function CatalogPage() {
  const [tab, setTab] = useState<Tab>('plans');
  const [planModal, setPlanModal] = useState<{ plan?: Plan } | null>(null);
  const [groupModal, setGroupModal] = useState<{ group?: Group } | null>(null);
  const plans = usePlans();
  const groups = useGroups();

  return (
    <>
      <PageHeader
        title="Tariflar va guruhlar"
        description="Klub katalogi: abonement turlari va mashg'ulot guruhlari."
        actions={
          tab === 'plans' ? (
            <Button icon={Plus} onClick={() => setPlanModal({})}>
              Tarif qo'shish
            </Button>
          ) : (
            <Button icon={Plus} onClick={() => setGroupModal({})}>
              Guruh qo'shish
            </Button>
          )
        }
      />

      <Tabs
        className="mb-6"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'plans', label: 'Tariflar', icon: Tag, count: plans.data?.length },
          { value: 'groups', label: 'Guruhlar', icon: Layers, count: groups.data?.length },
        ]}
      />

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
          {tab === 'plans' ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {plans.isLoading && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
              {plans.data?.map((p, i) => <PlanCard key={p.id} plan={p} index={i} onEdit={() => setPlanModal({ plan: p })} />)}
              {plans.data?.length === 0 && <EmptyState icon={Tag} title="Tariflar yo'q" className="col-span-full" />}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {groups.isLoading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-52 rounded-2xl" />)}
              {groups.data?.map((g, i) => <GroupCard key={g.id} group={g} index={i} onEdit={() => setGroupModal({ group: g })} />)}
              {groups.data?.length === 0 && <EmptyState icon={Layers} title="Guruhlar yo'q" className="col-span-full" />}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <PlanFormModal open={!!planModal} onClose={() => setPlanModal(null)} plan={planModal?.plan} />
      <GroupFormModal open={!!groupModal} onClose={() => setGroupModal(null)} group={groupModal?.group} />
    </>
  );
}

function PlanCard({ plan: p, index, onEdit }: { plan: Plan; index: number; onEdit: () => void }) {
  const save = useSavePlan();
  const remove = useRemovePlan();
  const toggle = (isActive: boolean) =>
    save.mutate({ id: p.id, input: { name: p.name, description: p.description, durationDays: p.durationDays, price: p.price, visitLimit: p.visitLimit, color: p.color, isActive } });

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4 }}
      className={cn('card group relative flex flex-col overflow-hidden', !p.isActive && 'opacity-70')}
    >
      <div className="relative h-24 overflow-hidden" style={{ background: `linear-gradient(135deg, ${p.color}, ${alpha(p.color, 0.72)})` }}>
        <BannerDecor />
        <div className="absolute -right-6 -bottom-10 size-32 rounded-full bg-white/20 blur-xl transition-transform duration-700 group-hover:scale-150" />
        <div className="absolute top-4 left-5 flex items-center gap-2">
          <span className="font-display text-lg font-semibold text-white">{p.name}</span>
        </div>
        {!p.isActive && (
          <Badge tone="neutral" className="absolute top-4 right-4 bg-black/30 text-white">
            Nofaol
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="font-display text-2xl font-semibold tracking-tight tabular-nums">{formatMoney(p.price, false)}</span>
          <span className="text-sm font-semibold text-muted">so'm</span>
        </div>
        {p.description && <p className="mt-1 text-[13px] text-muted">{p.description}</p>}
        <ul className="mt-4 space-y-2 text-[13px]">
          <li className="flex items-center gap-2">
            <CalendarClock className="size-4 text-subtle" />
            {p.durationDays} kun
          </li>
          <li className="flex items-center gap-2">
            {p.visitLimit ? <Users className="size-4 text-subtle" /> : <InfinityIcon className="size-4 text-subtle" />}
            {p.visitLimit ? `${p.visitLimit} ta tashrif` : 'Cheksiz tashrif'}
          </li>
        </ul>
        <div className="mt-4 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-surface-2 py-2">
            <div className="font-display text-lg font-semibold">{p.activeCount}</div>
            <div className="text-[11px] text-subtle">faol</div>
          </div>
          <div className="rounded-xl bg-surface-2 py-2">
            <div className="font-display text-lg font-semibold">{p.soldCount}</div>
            <div className="text-[11px] text-subtle">sotilgan</div>
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-5">
          <Switch checked={p.isActive} onChange={toggle} disabled={save.isPending} />
          <div className="flex gap-1">
            <Button size="icon-sm" variant="ghost" aria-label="Tahrirlash" onClick={onEdit}>
              <Pencil className="size-4" />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="O'chirish"
              className="hover:text-rose-500"
              onClick={async () => {
                if (await confirm({ title: `«${p.name}» tarifini o'chirasizmi?`, description: p.soldCount ? "Bu tarif bo'yicha abonementlar sotilgan — o'chirib bo'lmaydi, nofaol qiling." : undefined, confirmText: "O'chirish" }))
                  remove.mutate(p.id);
              }}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function GroupCard({ group: g, index, onEdit }: { group: Group; index: number; onEdit: () => void }) {
  const remove = useRemoveGroup();
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4 }}
      className="card group relative overflow-hidden p-5"
    >
      <span className="absolute -top-12 -right-12 size-36 rounded-full opacity-30 blur-2xl transition-opacity group-hover:opacity-50" style={{ background: g.color }} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-2xl text-white shadow-lg" style={{ background: g.color }}>
            <Layers className="size-5" />
          </div>
          <div>
            <div className="font-display text-base font-semibold">{g.name}</div>
            <div className="text-xs text-subtle">{g.description ?? 'Tavsif yo‘q'}</div>
          </div>
        </div>
        <div className="flex gap-1">
          <Button size="icon-sm" variant="ghost" aria-label="Tahrirlash" onClick={onEdit}>
            <Pencil className="size-4" />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="O'chirish"
            className="hover:text-rose-500"
            onClick={async () => {
              if (await confirm({ title: `«${g.name}» guruhini o'chirasizmi?`, confirmText: "O'chirish" })) remove.mutate(g.id);
            }}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
      <div className="relative mt-5 flex items-end justify-between">
        <div className="flex items-center gap-2.5">
          {g.coachName ? (
            <>
              <Avatar name={g.coachName} size="xs" />
              <div>
                <div className="text-[11px] text-subtle">Murabbiy</div>
                <div className="text-[13px] font-bold">{g.coachName}</div>
              </div>
            </>
          ) : (
            <span className="text-[13px] text-subtle">Murabbiy biriktirilmagan</span>
          )}
        </div>
        <div className="text-right">
          <div className="font-display text-2xl leading-none font-semibold">{g.clientCount}</div>
          <div className="text-[11px] text-subtle">a'zo</div>
        </div>
      </div>
    </motion.div>
  );
}
