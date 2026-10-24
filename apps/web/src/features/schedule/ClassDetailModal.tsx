import type { ClassSession } from '@sportklub/shared';
import { todayISO } from '@sportklub/shared';
import { CalendarDays, ClipboardCheck, Clock, MapPin, Pencil, Trash2, UserRound, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useRemoveClass } from '@/api/hooks';
import { PhaseBadge } from '@/components/shared/ClassItem';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/Progress';
import { alpha } from '@/lib/colors';
import { formatDayTitle } from '@/lib/format';
import { useCan } from '@/store/auth';
import { confirm } from '@/store/confirm';

interface Props {
  session: ClassSession | null;
  onClose: () => void;
  onEdit: (s: ClassSession) => void;
}

export function ClassDetailModal({ session: s, onClose, onEdit }: Props) {
  const navigate = useNavigate();
  const canManage = useCan('schedule.manage');
  const canMark = useCan('attendance.mark');
  const remove = useRemoveClass();
  const color = s?.groupColor ?? '#64748b';

  const onDelete = async () => {
    if (!s) return;
    const ok = await confirm({
      title: "Mashg'ulotni o'chirasizmi?",
      description: s.markedCount ? `Bu mashg'ulot uchun ${s.markedCount} ta davomat belgisi ham o'chiriladi.` : `${s.title} · ${s.date} ${s.startTime}`,
      confirmText: "O'chirish",
    });
    if (ok) remove.mutate(s.id, { onSuccess: onClose });
  };

  return (
    <Modal
      open={!!s}
      onClose={onClose}
      size="sm"
      title={s?.title}
      description={s && formatDayTitle(s.date)}
      icon={
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl" style={{ background: alpha(color, 0.15), color }}>
          <CalendarDays className="size-5" />
        </div>
      }
      footer={
        s && (
          <>
            {canManage && (
              <Button variant="ghost" icon={Trash2} className="hover:bg-rose-500/10 hover:text-rose-500 sm:mr-auto" onClick={onDelete} loading={remove.isPending}>
                O'chirish
              </Button>
            )}
            {canManage && (
              <Button variant="outline" icon={Pencil} onClick={() => onEdit(s)}>
                Tahrirlash
              </Button>
            )}
            {canMark && s.date <= todayISO() && (
              <Button icon={ClipboardCheck} onClick={() => navigate(`/attendance?class=${s.id}&date=${s.date}`)}>
                Davomat
              </Button>
            )}
          </>
        )
      }
    >
      {s && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <PhaseBadge c={s} />
            {s.groupName && (
              <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: alpha(color, 0.14), color }}>
                {s.groupName}
              </span>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-3">
            <Info icon={<Clock className="size-4" />} label="Vaqt" value={`${s.startTime} – ${s.endTime}`} />
            <Info icon={<UserRound className="size-4" />} label="Murabbiy" value={s.coachName} />
            <Info icon={<MapPin className="size-4" />} label="Zal" value={s.room ?? '—'} />
            <Info icon={<Users className="size-4" />} label="Guruh a'zolari" value={`${s.rosterSize}${s.capacity ? ` / ${s.capacity}` : ''}`} />
          </dl>
          {s.markedCount > 0 && (
            <div className="rounded-2xl border border-line bg-surface-2 p-4">
              <div className="mb-2 flex justify-between text-[13px]">
                <span className="font-semibold text-muted">Davomat</span>
                <span className="font-bold tabular-nums">
                  {s.presentCount} / {s.markedCount} keldi
                </span>
              </div>
              <ProgressBar value={(s.presentCount / s.markedCount) * 100} color="#10b981" height="h-2" />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function Info({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line p-3">
      <dt className="flex items-center gap-1.5 text-xs font-semibold text-subtle">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-bold">{value}</dd>
    </div>
  );
}
