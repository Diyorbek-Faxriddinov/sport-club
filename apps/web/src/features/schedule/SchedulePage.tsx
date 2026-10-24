import type { ClassSession } from '@sportklub/shared';
import { addDays, MONTHS_SHORT, parseISODate, startOfWeek, todayISO } from '@sportklub/shared';
import { CalendarDays, ChevronLeft, ChevronRight, LayoutGrid, List, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useClasses, useCoaches, useGroups } from '@/api/hooks';
import { ClassItem } from '@/components/shared/ClassItem';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Input';
import { Segmented } from '@/components/ui/Segmented';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { formatDayTitle } from '@/lib/format';
import { useCan, useCurrentUser } from '@/store/auth';
import { ClassDetailModal } from './ClassDetailModal';
import { ClassFormModal, type ClassDraft } from './ClassFormModal';
import { WeekView } from './WeekView';

type View = 'week' | 'agenda';

const MONTHS_SHORT_CAP = MONTHS_SHORT.map((m) => m[0]!.toUpperCase() + m.slice(1));

function weekLabel(start: string) {
  const a = parseISODate(start);
  const b = parseISODate(addDays(start, 6));
  const same = a.getMonth() === b.getMonth();
  return same
    ? `${a.getDate()} — ${b.getDate()} ${MONTHS_SHORT_CAP[b.getMonth()]} ${b.getFullYear()}`
    : `${a.getDate()} ${MONTHS_SHORT_CAP[a.getMonth()]} — ${b.getDate()} ${MONTHS_SHORT_CAP[b.getMonth()]} ${b.getFullYear()}`;
}

export default function SchedulePage() {
  const user = useCurrentUser();
  const desktop = useIsDesktop();
  const canManage = useCan('schedule.manage');
  const canFilter = user.role === 'admin' || user.role === 'owner';
  const today = todayISO();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const [view, setView] = useState<View>(() => (desktop ? 'week' : 'agenda'));
  const [groupId, setGroupId] = useState<number | undefined>();
  const [coachId, setCoachId] = useState<number | undefined>();
  const [selected, setSelected] = useState<ClassSession | null>(null);
  const [form, setForm] = useState<{ session?: ClassSession; draft?: ClassDraft } | null>(null);

  const groups = useGroups();
  const coaches = useCoaches(canFilter);
  const list = useClasses({ from: weekStart, to: addDays(weekStart, 6), groupId, coachId });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const isThisWeek = weekStart === startOfWeek(today);

  const description =
    user.role === 'coach' ? "Sizga biriktirilgan mashg'ulotlar." : user.role === 'client' ? "Guruhingiz mashg'ulotlari." : "Klubning haftalik mashg'ulotlar jadvali.";

  return (
    <>
      <PageHeader
        title="Jadval"
        description={description}
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setForm({ draft: { date: today < weekStart ? weekStart : today } })}>
              Mashg'ulot qo'shish
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Oldingi hafta" onClick={() => setWeekStart(addDays(weekStart, -7))}>
              <ChevronLeft className="size-4" />
            </Button>
            <Button variant={isThisWeek ? 'secondary' : 'outline'} size="md" onClick={() => setWeekStart(startOfWeek(today))}>
              Bugun
            </Button>
            <Button variant="outline" size="icon" aria-label="Keyingi hafta" onClick={() => setWeekStart(addDays(weekStart, 7))}>
              <ChevronRight className="size-4" />
            </Button>
            <motion.h2 key={weekStart} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="ml-2 font-display text-base font-semibold whitespace-nowrap">
              {weekLabel(weekStart)}
            </motion.h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            {user.role !== 'client' && (
              <Select value={groupId ?? ''} onChange={(e) => setGroupId(Number(e.target.value) || undefined)} className="h-10 w-40" aria-label="Guruh">
                <option value="">Barcha guruhlar</option>
                {groups.data?.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </Select>
            )}
            {canFilter && (
              <Select value={coachId ?? ''} onChange={(e) => setCoachId(Number(e.target.value) || undefined)} className="h-10 w-52" aria-label="Murabbiy">
                <option value="">Barcha murabbiylar</option>
                {coaches.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </Select>
            )}
            <Segmented
              value={view}
              onChange={setView}
              aria-label="Ko'rinish"
              options={[
                { value: 'week', label: 'Hafta', icon: LayoutGrid },
                { value: 'agenda', label: "Ro'yxat", icon: List },
              ]}
            />
          </div>
        </div>

        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : view === 'week' ? (
          <div className={list.isFetching ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
            <WeekView
              weekStart={weekStart}
              classes={list.data}
              onOpen={setSelected}
              onSlot={canManage ? (date, startTime) => setForm({ draft: { date, startTime } }) : undefined}
            />
          </div>
        ) : list.data.length === 0 ? (
          <EmptyState icon={CalendarDays} title="Bu hafta mashg'ulot yo'q" description="Boshqa haftani tanlang yoki filtrlarni o'zgartiring." />
        ) : (
          <div className="divide-y divide-line">
            {days.map((d, i) => {
              const items = list.data.filter((c) => c.date === d);
              return (
                <motion.section key={d} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="px-3 py-3 sm:px-4">
                  <div className="flex items-center gap-2 px-2 pb-1.5">
                    <h3 className="text-sm font-bold">{formatDayTitle(d)}</h3>
                    {d === today && (
                      <Badge tone="brand" dot pulse>
                        Bugun
                      </Badge>
                    )}
                    <span className="text-xs text-subtle">{items.length ? `${items.length} ta` : "mashg'ulot yo'q"}</span>
                  </div>
                  {items.map((c) => (
                    <button key={c.id} type="button" className="block w-full text-left" onClick={() => setSelected(c)}>
                      <ClassItem c={c} />
                    </button>
                  ))}
                </motion.section>
              );
            })}
          </div>
        )}
      </Card>

      <ClassDetailModal
        session={selected}
        onClose={() => setSelected(null)}
        onEdit={(s) => {
          setSelected(null);
          setForm({ session: s });
        }}
      />
      <ClassFormModal open={!!form} onClose={() => setForm(null)} session={form?.session} draft={form?.draft} />
    </>
  );
}
