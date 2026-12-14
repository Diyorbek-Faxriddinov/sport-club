import type { ClassSession } from '@sportklub/shared';
import { addDays, classInputSchema, todayISO } from '@sportklub/shared';
import { CalendarPlus, Pencil, Repeat } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/api';
import { useClasses, useCoaches, useGroups, useSaveClass } from '@/api/hooks';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { useZodForm } from '@/hooks/useZodForm';
import { handleFormError } from '@/lib/notify';
import { confirm } from '@/store/confirm';

export interface ClassDraft {
  date?: string;
  startTime?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  session?: ClassSession | null;
  draft?: ClassDraft | null;
}

const blank = (d?: ClassDraft | null) => ({
  title: '',
  date: d?.date ?? todayISO(),
  startTime: d?.startTime ?? '18:00',
  endTime: d?.startTime ? `${String(Math.min(23, Number(d.startTime.slice(0, 2)) + 1)).padStart(2, '0')}:${d.startTime.slice(3)}` : '19:00',
  groupId: '',
  coachId: '',
  room: '',
  capacity: '',
  repeatWeeks: '0',
});

const fromSession = (s: ClassSession) => ({
  title: s.title,
  date: s.date,
  startTime: s.startTime,
  endTime: s.endTime,
  groupId: s.groupId ? String(s.groupId) : '',
  coachId: String(s.coachId),
  room: s.room ?? '',
  capacity: s.capacity ? String(s.capacity) : '',
  repeatWeeks: '0',
});

export function ClassFormModal({ open, onClose, session, draft }: Props) {
  const groups = useGroups();
  const coaches = useCoaches(open);
  // Nilsen H5: zal nomi erkin matn edi — «1 zal» va «1-zal» ikki xil zal bo'lib qolardi
  const recent = useClasses({ from: addDays(todayISO(), -56), to: addDays(todayISO(), 28) }, open);
  const rooms = useMemo(() => [...new Set((recent.data ?? []).map((c) => c.room).filter((r): r is string => !!r))].sort(), [recent.data]);
  const save = useSaveClass();
  const form = useZodForm(classInputSchema, blank(draft));
  const { reset } = form;

  useEffect(() => {
    if (open) reset(session ? fromSession(session) : blank(draft));
  }, [open, session, draft, reset]);

  const onGroup = (value: string) => {
    const g = groups.data?.find((x) => String(x.id) === value);
    form.patch({
      groupId: value,
      ...(g && !form.values.title ? { title: g.name } : {}),
      ...(g?.coachId && !form.values.coachId ? { coachId: String(g.coachId) } : {}),
    });
  };

  const send = (input: Parameters<typeof save.mutate>[0]['input']) =>
    save.mutate(
      { id: session?.id, input },
      {
        onSuccess: onClose,
        onError: async (e) => {
          const conflict = e instanceof ApiError ? e.conflict : null;
          if (conflict) {
            const ok = await confirm({
              tone: 'warning',
              title: "Jadvalda to'qnashuv bor",
              description: (
                <span className="block space-y-1.5">
                  {conflict.conflicts.slice(0, 5).map((c) => (
                    <span key={c} className="block rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[13px] text-amber-700 dark:text-amber-300">
                      {c}
                    </span>
                  ))}
                  {conflict.conflicts.length > 5 && <span className="block text-xs">va yana {conflict.conflicts.length - 5} ta…</span>}
                  <span className="block pt-1">Baribir saqlansinmi?</span>
                </span>
              ),
              confirmText: 'Baribir saqlash',
            });
            if (ok) send({ ...input, force: true });
            else toast.info("Saqlanmadi — vaqt yoki murabbiyni o'zgartiring");
            return;
          }
          handleFormError(e, form.setServerErrors);
        },
      },
    );

  const submit = form.submit((input) => send(input));
  const repeat = Number(form.values.repeatWeeks);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={session ? "Mashg'ulotni tahrirlash" : "Yangi mashg'ulot"}
      description={session ? `${session.title} · ${session.date}` : "Jadvalga mashg'ulot qo'shing — kerak bo'lsa har hafta takrorlang."}
      icon={<div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-indigo-500/12 text-indigo-500">{session ? <Pencil className="size-5" /> : <CalendarPlus className="size-5" />}</div>}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" form="class-form" loading={save.isPending}>
            {session ? 'Saqlash' : repeat > 0 ? `${repeat + 1} ta mashg'ulot yaratish` : "Jadvalga qo'shish"}
          </Button>
        </>
      }
    >
      <form id="class-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-6">
        <SelectField label="Guruh" className="sm:col-span-3" {...form.field('groupId')} onChange={(e) => onGroup(e.target.value)} error={form.errors.groupId}>
          <option value="">Ochiq (guruhsiz)</option>
          {groups.data?.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Murabbiy" required className="sm:col-span-3" {...form.field('coachId')} error={form.errors.coachId}>
          <option value="">Tanlang…</option>
          {coaches.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName}
            </option>
          ))}
        </SelectField>
        <TextField label="Nomi" required placeholder="Kechki fitnes" className="sm:col-span-6" {...form.field('title')} error={form.errors.title} />
        <TextField label="Sana" type="date" required className="sm:col-span-2" {...form.field('date')} error={form.errors.date} />
        <TextField label="Boshlanish" type="time" required className="sm:col-span-2" {...form.field('startTime')} error={form.errors.startTime} />
        <TextField label="Tugash" type="time" required className="sm:col-span-2" {...form.field('endTime')} error={form.errors.endTime} />
        <TextField
          label="Zal"
          placeholder="Ro'yxatdan tanlang"
          list="class-room-options"
          autoComplete="off"
          className="sm:col-span-3"
          {...form.field('room')}
          error={form.errors.room}
          hint={rooms.length ? `Mavjud: ${rooms.join(', ')}` : undefined}
        />
        <datalist id="class-room-options">
          {rooms.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
        <TextField label="Sig'im" type="number" min={1} placeholder="20" suffix="kishi" className="sm:col-span-3" {...form.field('capacity')} error={form.errors.capacity} />
        {!session && (
          <SelectField
            label={
              <span className="inline-flex items-center gap-1.5">
                <Repeat className="size-3.5" /> Takrorlash
              </span>
            }
            className="sm:col-span-6"
            {...form.field('repeatWeeks')}
            error={form.errors.repeatWeeks}
            hint={repeat > 0 ? `Har hafta shu kuni, jami ${repeat + 1} ta mashg'ulot` : undefined}
          >
            <option value="0">Takrorlanmaydi</option>
            {[1, 2, 3, 4, 6, 8, 12].map((n) => (
              <option key={n} value={n}>
                Yana {n} hafta
              </option>
            ))}
          </SelectField>
        )}
      </form>
    </Modal>
  );
}
