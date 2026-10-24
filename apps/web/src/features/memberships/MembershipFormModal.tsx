import type { Client, Plan } from '@sportklub/shared';
import { addDays, diffDays, membershipInputSchema, todayISO } from '@sportklub/shared';
import { Check, IdCard, Infinity as InfinityIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useCreateMembership, usePlans } from '@/api/hooks';
import { ClientPicker } from '@/components/shared/ClientPicker';
import { METHOD_ICONS } from '@/components/shared/StatusBadges';
import { Button } from '@/components/ui/Button';
import { Field, TextField } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Feedback';
import { Checkbox } from '@/components/ui/Controls';
import { Modal } from '@/components/ui/Modal';
import { Segmented } from '@/components/ui/Segmented';
import { useZodForm } from '@/hooks/useZodForm';
import { cn } from '@/lib/cn';
import { formatDate, formatMoney } from '@/lib/format';
import { handleFormError } from '@/lib/notify';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Oldindan tanlangan mijoz (mijoz sahifasidan ochilganda) */
  client?: Pick<Client, 'id' | 'fullName'> | null;
  defaultStart?: string;
}

type Method = 'cash' | 'card' | 'transfer';

export function MembershipFormModal({ open, onClose, client, defaultStart }: Props) {
  const plans = usePlans();
  const create = useCreateMembership();
  const [picked, setPicked] = useState<Pick<Client, 'id' | 'fullName'> | null>(client ?? null);
  const active = (plans.data ?? []).filter((p) => p.isActive);

  const initial = () => ({
    clientId: client ? String(client.id) : '',
    planId: '',
    startDate: defaultStart ?? todayISO(),
    endDate: '',
    price: '',
    recordPayment: true as boolean,
    paymentMethod: 'cash' as Method,
  });
  const form = useZodForm(membershipInputSchema, initial());
  const { reset, patch } = form;

  useEffect(() => {
    if (!open) return;
    reset(initial());
    setPicked(client ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client, defaultStart, reset]);

  const plan = active.find((p) => String(p.id) === form.values.planId);

  const choosePlan = (p: Plan) => patch({ planId: String(p.id), price: String(p.price), endDate: addDays(form.values.startDate, p.durationDays - 1) });

  const setStart = (start: string) => patch({ startDate: start, endDate: plan && start ? addDays(start, plan.durationDays - 1) : form.values.endDate });

  const submit = form.submit((input) =>
    create.mutate(input, {
      onSuccess: onClose,
      onError: (e) => handleFormError(e, form.setServerErrors),
    }),
  );

  const days = form.values.startDate && form.values.endDate ? diffDays(form.values.endDate, form.values.startDate) + 1 : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Abonement rasmiylashtirish"
      description={client ? client.fullName : 'Mijoz, tarif va muddatni tanlang'}
      icon={
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-500/12 text-brand-500">
          <IdCard className="size-5" />
        </div>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" form="membership-form" loading={create.isPending}>
            {form.values.recordPayment ? "Rasmiylashtirish va to'lash" : 'Rasmiylashtirish'}
          </Button>
        </>
      }
    >
      <form id="membership-form" onSubmit={submit} noValidate className="space-y-5">
        {!client && (
          <Field label="Mijoz" required error={form.errors.clientId}>
            <ClientPicker
              value={picked}
              invalid={!!form.errors.clientId}
              onChange={(c) => {
                setPicked(c);
                form.set('clientId', c ? String(c.id) : '');
              }}
            />
          </Field>
        )}

        <Field label="Tarif" required error={form.errors.planId}>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {plans.isLoading && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[84px] rounded-2xl" />)}
            {active.map((p) => {
              const selected = form.values.planId === String(p.id);
              return (
                <motion.button
                  key={p.id}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => choosePlan(p)}
                  className={cn(
                    'relative flex items-start gap-3 overflow-hidden rounded-2xl border p-3.5 text-left transition-colors',
                    selected ? 'border-transparent ring-2 ring-brand-500' : 'border-line hover:border-subtle/60',
                  )}
                >
                  <span className="absolute inset-y-0 left-0 w-1" style={{ background: p.color }} />
                  <div className="min-w-0 flex-1 pl-1">
                    <div className="font-bold">{p.name}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      {p.durationDays} kun ·
                      {p.visitLimit ? (
                        ` ${p.visitLimit} ta tashrif`
                      ) : (
                        <>
                          <InfinityIcon className="size-3.5" /> cheksiz
                        </>
                      )}
                    </div>
                    <div className="mt-2 font-display text-[15px] font-semibold">{formatMoney(p.price)}</div>
                  </div>
                  <span className={cn('grid size-5 place-items-center rounded-full border transition', selected ? 'border-brand-500 bg-brand-500 text-white' : 'border-line')}>
                    {selected && <Check className="size-3" strokeWidth={3.5} />}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Boshlanish" type="date" required value={form.values.startDate} onChange={(e) => setStart(e.target.value)} error={form.errors.startDate} />
          <TextField label="Tugash" type="date" required {...form.field('endDate')} error={form.errors.endDate} hint={days > 0 ? `${days} kun` : undefined} />
          <TextField label="Narx" type="number" min={0} step={1000} suffix="so'm" {...form.field('price')} error={form.errors.price} />
        </div>

        <div className="rounded-2xl border border-line bg-surface-2 p-4">
          <Checkbox checked={form.values.recordPayment} onChange={(v) => form.set('recordPayment', v)} label="To'lovni hozir qabul qilish" />
          {form.values.recordPayment && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden">
              <div className="pt-3">
                <Segmented
                  fullWidth
                  value={form.values.paymentMethod}
                  onChange={(v) => form.set('paymentMethod', v)}
                  options={[
                    { value: 'cash', label: 'Naqd', icon: METHOD_ICONS.cash },
                    { value: 'card', label: 'Karta', icon: METHOD_ICONS.card },
                    { value: 'transfer', label: "O'tkazma", icon: METHOD_ICONS.transfer },
                  ]}
                />
              </div>
            </motion.div>
          )}
        </div>

        {plan && form.values.endDate && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-gradient px-5 py-4 text-white shadow-[0_12px_30px_-12px_rgba(255,77,46,0.8)]"
          >
            <div>
              <div className="text-xs font-semibold text-white/75">Jami</div>
              <div className="font-display text-xl font-semibold">{formatMoney(Number(form.values.price) || 0)}</div>
            </div>
            <div className="text-right text-sm">
              <div className="font-bold">{plan.name}</div>
              <div className="text-white/80">
                {formatDate(form.values.startDate)} — {formatDate(form.values.endDate)}
              </div>
            </div>
          </motion.div>
        )}
      </form>
    </Modal>
  );
}
