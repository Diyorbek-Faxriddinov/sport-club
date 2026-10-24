import type { Group, Plan } from '@sportklub/shared';
import { groupInputSchema, planInputSchema } from '@sportklub/shared';
import { Layers, Tag } from 'lucide-react';
import { useEffect } from 'react';
import { useCoaches, useSaveGroup, useSavePlan } from '@/api/hooks';
import { Button } from '@/components/ui/Button';
import { ColorPicker, Switch } from '@/components/ui/Controls';
import { Field, SelectField, TextareaField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { useZodForm } from '@/hooks/useZodForm';
import { cn } from '@/lib/cn';
import { handleFormError } from '@/lib/notify';

/* ───────────── Tarif ───────────── */

const planInitial = (p?: Plan | null) => ({
  name: p?.name ?? '',
  description: p?.description ?? '',
  durationDays: p ? String(p.durationDays) : '30',
  price: p ? String(p.price) : '',
  visitLimit: p?.visitLimit ? String(p.visitLimit) : '',
  color: p?.color ?? '#ff5b1f',
  isActive: p?.isActive ?? true,
});

export function PlanFormModal({ open, onClose, plan }: { open: boolean; onClose: () => void; plan?: Plan | null }) {
  const form = useZodForm(planInputSchema, planInitial(plan));
  const save = useSavePlan();
  const { reset } = form;

  useEffect(() => {
    if (open) reset(planInitial(plan));
  }, [open, plan, reset]);

  const submit = form.submit((input) => save.mutate({ id: plan?.id, input }, { onSuccess: onClose, onError: (e) => handleFormError(e, form.setServerErrors) }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={plan ? 'Tarifni tahrirlash' : 'Yangi tarif'}
      description="Narx, muddat va tashriflar chegarasi"
      icon={
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl text-white" style={{ background: form.values.color }}>
          <Tag className="size-5" />
        </div>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" form="plan-form" loading={save.isPending}>
            Saqlash
          </Button>
        </>
      }
    >
      <form id="plan-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField label="Nomi" required placeholder="Oylik" className="sm:col-span-2" {...form.field('name')} error={form.errors.name} />
        <TextField label="Narx" required type="number" min={0} step={1000} suffix="so'm" {...form.field('price')} error={form.errors.price} />
        <TextField label="Tashriflar chegarasi" type="number" min={1} placeholder="Cheksiz" suffix="marta" {...form.field('visitLimit')} error={form.errors.visitLimit} hint="Bo'sh qoldirsangiz — cheksiz" />
        <Field label="Muddat" required error={form.errors.durationDays} className="sm:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            {[30, 90, 180, 365].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => form.set('durationDays', String(d))}
                className={cn(
                  'h-9 rounded-xl border px-3 text-[13px] font-bold transition',
                  form.values.durationDays === String(d) ? 'border-brand-500 bg-brand-500/10 text-brand-600 dark:text-brand-400' : 'border-line hover:border-subtle',
                )}
              >
                {d} kun
              </button>
            ))}
            <input
              type="number"
              min={1}
              aria-label="Kunlar soni"
              value={form.values.durationDays}
              onChange={(e) => form.set('durationDays', e.target.value)}
              className="h-9 w-24 rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-brand-500"
            />
          </div>
        </Field>
        <TextareaField label="Tavsif" rows={2} placeholder="Qisqa izoh" className="sm:col-span-2" {...form.field('description')} error={form.errors.description} />
        <Field label="Rang" className="sm:col-span-2">
          <ColorPicker value={form.values.color} onChange={(c) => form.set('color', c)} />
        </Field>
        <div className="rounded-2xl border border-line p-4 sm:col-span-2">
          <Switch checked={form.values.isActive} onChange={(v) => form.set('isActive', v)} label="Sotuvda" description="Nofaol tarifni yangi abonementlarda tanlab bo'lmaydi" />
        </div>
      </form>
    </Modal>
  );
}

/* ───────────── Guruh ───────────── */

const groupInitial = (g?: Group | null) => ({
  name: g?.name ?? '',
  description: g?.description ?? '',
  color: g?.color ?? '#6366f1',
  coachId: g?.coachId ? String(g.coachId) : '',
});

export function GroupFormModal({ open, onClose, group }: { open: boolean; onClose: () => void; group?: Group | null }) {
  const form = useZodForm(groupInputSchema, groupInitial(group));
  const save = useSaveGroup();
  const coaches = useCoaches(open);
  const { reset } = form;

  useEffect(() => {
    if (open) reset(groupInitial(group));
  }, [open, group, reset]);

  const submit = form.submit((input) => save.mutate({ id: group?.id, input }, { onSuccess: onClose, onError: (e) => handleFormError(e, form.setServerErrors) }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={group ? 'Guruhni tahrirlash' : 'Yangi guruh'}
      description="Guruh mijozlarni mashg'ulotlarga bog'laydi"
      icon={
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl text-white" style={{ background: form.values.color }}>
          <Layers className="size-5" />
        </div>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" form="group-form" loading={save.isPending}>
            Saqlash
          </Button>
        </>
      }
    >
      <form id="group-form" onSubmit={submit} noValidate className="grid gap-4">
        <TextField label="Nomi" required placeholder="Fitnes-A" {...form.field('name')} error={form.errors.name} />
        <SelectField label="Asosiy murabbiy" {...form.field('coachId')} error={form.errors.coachId}>
          <option value="">Biriktirilmagan</option>
          {coaches.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName}
            </option>
          ))}
        </SelectField>
        <TextareaField label="Tavsif" rows={2} placeholder="Daraja, yo'nalish…" {...form.field('description')} error={form.errors.description} />
        <Field label="Rang">
          <ColorPicker value={form.values.color} onChange={(c) => form.set('color', c)} />
        </Field>
      </form>
    </Modal>
  );
}
