import type { Client } from '@sportklub/shared';
import { clientInputSchema } from '@sportklub/shared';
import { Phone, UserPlus, UserRound } from 'lucide-react';
import { useEffect } from 'react';
import { useCreateClient, useGroups, useUpdateClient } from '@/api/hooks';
import { Button } from '@/components/ui/Button';
import { Field, SelectField, TextareaField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Segmented } from '@/components/ui/Segmented';
import { useZodForm } from '@/hooks/useZodForm';
import { handleFormError } from '@/lib/notify';

interface Props {
  open: boolean;
  onClose: () => void;
  client?: Client | null;
  onSaved?: (c: Client) => void;
}

const empty = { fullName: '', phone: '', gender: '', birthDate: '', groupId: '', note: '' };

const fromClient = (c?: Client | null) =>
  c
    ? { fullName: c.fullName, phone: c.phone, gender: c.gender ?? '', birthDate: c.birthDate ?? '', groupId: c.groupId ? String(c.groupId) : '', note: c.note ?? '' }
    : empty;

export function ClientFormModal({ open, onClose, client, onSaved }: Props) {
  const form = useZodForm(clientInputSchema, fromClient(client));
  const groups = useGroups();
  const create = useCreateClient();
  const update = useUpdateClient();
  const pending = create.isPending || update.isPending;
  const { reset } = form;

  useEffect(() => {
    if (open) reset(fromClient(client));
  }, [open, client, reset]);

  const submit = form.submit((input) => {
    const opts = {
      onSuccess: (c: Client) => {
        onSaved?.(c);
        onClose();
      },
      onError: (e: unknown) => handleFormError(e, form.setServerErrors),
    };
    if (client) update.mutate({ id: client.id, input }, opts);
    else create.mutate(input, opts);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={client ? 'Mijozni tahrirlash' : 'Yangi mijoz'}
      description={client ? client.fullName : "Mijozni ro'yxatga oling — abonementni keyin biriktirasiz."}
      icon={
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-500/12 text-brand-500">
          {client ? <UserRound className="size-5" /> : <UserPlus className="size-5" />}
        </div>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" form="client-form" loading={pending}>
            {client ? 'Saqlash' : "Mijozni qo'shish"}
          </Button>
        </>
      }
    >
      <form id="client-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField label="Ism familiya" required placeholder="Jasur Karimov" className="sm:col-span-2" {...form.field('fullName')} error={form.errors.fullName} />
        <TextField label="Telefon" required icon={Phone} placeholder="+998 90 123 45 67" inputMode="tel" {...form.field('phone')} error={form.errors.phone} />
        <TextField label="Tug'ilgan sana" type="date" {...form.field('birthDate')} error={form.errors.birthDate} />
        <Field label="Jinsi" error={form.errors.gender}>
          <Segmented
            fullWidth
            value={form.values.gender}
            onChange={(v) => form.set('gender', v)}
            options={[
              { value: 'male', label: 'Erkak' },
              { value: 'female', label: 'Ayol' },
              { value: '', label: "Ko'rsatilmagan" },
            ]}
          />
        </Field>
        <SelectField label="Guruh" {...form.field('groupId')} error={form.errors.groupId}>
          <option value="">Guruhsiz</option>
          {groups.data?.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
              {g.coachName ? ` — ${g.coachName}` : ''}
            </option>
          ))}
        </SelectField>
        <TextareaField label="Izoh" placeholder="Sog'liq holati, afzal vaqt va h.k." className="sm:col-span-2" rows={3} {...form.field('note')} error={form.errors.note} />
      </form>
    </Modal>
  );
}
