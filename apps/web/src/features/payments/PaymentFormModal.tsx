import type { Client } from '@sportklub/shared';
import { CLIENT_STATUS_LABELS, paymentInputSchema, todayISO } from '@sportklub/shared';
import { Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useClient, useCreatePayment } from '@/api/hooks';
import { ClientPicker } from '@/components/shared/ClientPicker';
import { METHOD_ICONS } from '@/components/shared/StatusBadges';
import { Button } from '@/components/ui/Button';
import { Field, SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Segmented } from '@/components/ui/Segmented';
import { useZodForm } from '@/hooks/useZodForm';
import { formatDate, formatMoney } from '@/lib/format';
import { handleFormError } from '@/lib/notify';

interface Props {
  open: boolean;
  onClose: () => void;
  client?: Pick<Client, 'id' | 'fullName'> | null;
  membershipId?: number | null;
}

type Method = 'cash' | 'card' | 'transfer';
type Status = 'paid' | 'pending';

export function PaymentFormModal({ open, onClose, client, membershipId }: Props) {
  const create = useCreatePayment();
  const [picked, setPicked] = useState<Pick<Client, 'id' | 'fullName'> | null>(client ?? null);

  const initial = () => ({
    clientId: client ? String(client.id) : '',
    membershipId: membershipId ? String(membershipId) : '',
    amount: '',
    method: 'cash' as Method,
    status: 'paid' as Status,
    paidOn: todayISO(),
    note: '',
  });
  const form = useZodForm(paymentInputSchema, initial());
  const { reset, patch } = form;
  const detail = useClient(Number(form.values.clientId) || 0);
  const memberships = detail.data?.memberships ?? [];

  useEffect(() => {
    if (!open) return;
    reset(initial());
    setPicked(client ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client, membershipId, reset]);

  // Abonement tanlanganda qolgan summani avtomatik qo'yamiz
  useEffect(() => {
    const m = memberships.find((x) => String(x.id) === form.values.membershipId);
    if (m && !form.values.amount) {
      const left = Math.max(0, m.price - m.paidAmount);
      if (left) patch({ amount: String(left) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.values.membershipId, memberships.length]);

  const submit = form.submit((input) =>
    create.mutate(input, {
      onSuccess: onClose,
      onError: (e) => handleFormError(e, form.setServerErrors),
    }),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="To'lov qabul qilish"
      description={client ? client.fullName : "To'lovni mijoz va abonementga bog'lang"}
      icon={
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-500/12 text-emerald-500">
          <Wallet className="size-5" />
        </div>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" form="payment-form" loading={create.isPending} variant="success">
            To'lovni saqlash
          </Button>
        </>
      }
    >
      <form id="payment-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        {!client && (
          <Field label="Mijoz" required error={form.errors.clientId} className="sm:col-span-2">
            <ClientPicker
              value={picked}
              invalid={!!form.errors.clientId}
              onChange={(c) => {
                setPicked(c);
                patch({ clientId: c ? String(c.id) : '', membershipId: '', amount: '' });
              }}
            />
          </Field>
        )}
        <SelectField
          label="Abonement"
          className="sm:col-span-2"
          disabled={!form.values.clientId}
          {...form.field('membershipId')}
          onChange={(e) => patch({ membershipId: e.target.value, amount: '' })}
          error={form.errors.membershipId}
          hint={!form.values.clientId ? 'Avval mijozni tanlang' : undefined}
        >
          <option value="">Abonementga bog'lanmagan</option>
          {memberships.map((m) => (
            <option key={m.id} value={m.id}>
              {m.planName} · {formatDate(m.startDate)} — {formatDate(m.endDate)} · {CLIENT_STATUS_LABELS[m.status]}
              {m.price > m.paidAmount ? ` · qoldiq ${formatMoney(m.price - m.paidAmount)}` : ''}
            </option>
          ))}
        </SelectField>
        <TextField label="Summa" required type="number" min={0} step={1000} suffix="so'm" inputMode="numeric" {...form.field('amount')} error={form.errors.amount} />
        <TextField label="Sana" required type="date" max={todayISO()} {...form.field('paidOn')} error={form.errors.paidOn} />
        <Field label="To'lov usuli" className="sm:col-span-2">
          <Segmented
            fullWidth
            value={form.values.method}
            onChange={(v) => form.set('method', v)}
            options={[
              { value: 'cash', label: 'Naqd', icon: METHOD_ICONS.cash },
              { value: 'card', label: 'Karta', icon: METHOD_ICONS.card },
              { value: 'transfer', label: "O'tkazma", icon: METHOD_ICONS.transfer },
            ]}
          />
        </Field>
        <Field label="Holat" className="sm:col-span-2">
          <Segmented
            fullWidth
            value={form.values.status}
            onChange={(v) => form.set('status', v)}
            options={[
              { value: 'paid', label: "To'langan" },
              { value: 'pending', label: 'Kutilmoqda (qarz)' },
            ]}
          />
        </Field>
        <TextField label="Izoh" placeholder="Ixtiyoriy" className="sm:col-span-2" {...form.field('note')} error={form.errors.note} />
      </form>
    </Modal>
  );
}
