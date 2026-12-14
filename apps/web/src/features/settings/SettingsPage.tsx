import { changePasswordSchema, ROLE_LABELS } from '@sportklub/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Clock, Database, KeyRound, Monitor, Moon, Palette, Phone, RotateCcw, Server, ShieldCheck, Sun, type LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { API_MODE } from '@/api';
import { useChangePassword } from '@/api/hooks';
import { resetDB } from '@/api/mock/db';
import { PageHeader } from '@/components/shared/PageHeader';
import { RoleBadge } from '@/components/shared/StatusBadges';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { BannerDecor } from '@/components/ui/Decor';
import { TextField } from '@/components/ui/Field';
import { useZodForm } from '@/hooks/useZodForm';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { handleFormError } from '@/lib/notify';
import { useCurrentUser } from '@/store/auth';
import { confirm } from '@/store/confirm';
import { useTheme, type ThemeMode } from '@/store/theme';

const THEMES: { mode: ThemeMode; label: string; icon: typeof Sun; preview: string }[] = [
  { mode: 'light', label: "Yorug'", icon: Sun, preview: 'bg-[#f3f5f9]' },
  { mode: 'dark', label: "Qorong'i", icon: Moon, preview: 'bg-[#080c13]' },
  { mode: 'system', label: 'Tizim', icon: Monitor, preview: 'bg-[linear-gradient(135deg,#f3f5f9_50%,#080c13_50%)]' },
];

export default function SettingsPage() {
  const user = useCurrentUser();
  const { mode, setMode } = useTheme();
  const qc = useQueryClient();
  const change = useChangePassword();
  const form = useZodForm(changePasswordSchema, { currentPassword: '', newPassword: '', confirmPassword: '' });

  const submit = form.submit((input) =>
    change.mutate(input, {
      onSuccess: () => form.reset({ currentPassword: '', newPassword: '', confirmPassword: '' }),
      onError: (e) => handleFormError(e, form.setServerErrors),
    }),
  );

  const onReset = async () => {
    if (!(await confirm({ title: "Demo ma'lumotlarni tiklaysizmi?", description: "Siz kiritgan barcha o'zgarishlar o'chadi va boshlang'ich demo holat qayta yaratiladi.", confirmText: 'Tiklash', tone: 'warning' })))
      return;
    resetDB();
    await qc.invalidateQueries();
    toast.success("Demo ma'lumotlar qayta yaratildi");
  };

  return (
    <>
      <PageHeader title="Sozlamalar" description="Profil, ko'rinish va xavfsizlik." />

      <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
        <Card className="h-fit overflow-hidden xl:sticky xl:top-24">
          <div className="relative h-28 bg-brand-gradient">
            <BannerDecor />
          </div>
          <div className="px-6 pb-6">
            {/* relative + z-10: avatar banner qatlamlari ostida qolib ketmasin */}
            <motion.div
              initial={{ scale: 0.7, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0.4, delay: 0.1 }}
              className="relative z-10 -mt-10 w-fit"
            >
              <Avatar name={user.fullName} size="lg" ring className="shadow-lg" />
              <span className="absolute -right-1 -bottom-1 size-4 rounded-full border-[3px] border-surface bg-emerald-500" title="Onlayn" />
            </motion.div>
            <h2 className="mt-3 font-display text-xl font-semibold">{user.fullName}</h2>
            <div className="mt-1.5 flex items-center gap-2 text-sm text-muted">
              @{user.username} <RoleBadge role={user.role} />
            </div>
            <dl className="mt-6 space-y-1">
              <Row icon={ShieldCheck} label="Rol" value={ROLE_LABELS[user.role]} />
              <Row icon={Phone} label="Telefon" value={user.phone ?? '—'} />
              <Row icon={Clock} label="Oxirgi kirish" value={user.lastLoginAt ? formatDateTime(user.lastLoginAt) : '—'} />
            </dl>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Ko'rinish"
              subtitle="Interfeys mavzusini tanlang"
              icon={
                <div className="grid size-10 place-items-center rounded-xl bg-violet-500/12 text-violet-500">
                  <Palette className="size-5" />
                </div>
              }
            />
            <div className="grid gap-3 p-5 sm:grid-cols-3">
              {THEMES.map((t) => {
                const on = mode === t.mode;
                return (
                  <motion.button
                    key={t.mode}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setMode(t.mode)}
                    className={cn('relative overflow-hidden rounded-2xl border p-2 text-left transition-colors', on ? 'border-transparent ring-2 ring-brand-500' : 'border-line hover:border-subtle')}
                  >
                    <div className={cn('relative h-20 overflow-hidden rounded-xl border border-line', t.preview)}>
                      <div className="absolute top-2.5 left-2.5 h-2 w-10 rounded-full bg-brand-500" />
                      <div className="absolute top-6 left-2.5 h-1.5 w-16 rounded-full bg-slate-400/50" />
                      <div className="absolute right-2.5 bottom-2.5 left-2.5 h-6 rounded-lg bg-slate-400/25" />
                    </div>
                    <div className="flex items-center justify-between px-1.5 pt-2.5 pb-1">
                      <span className="flex items-center gap-2 text-sm font-bold">
                        <t.icon className="size-4" />
                        {t.label}
                      </span>
                      {on && (
                        <motion.span layoutId="theme-check" className="grid size-5 place-items-center rounded-full bg-brand-500 text-white">
                          <Check className="size-3" strokeWidth={3.5} />
                        </motion.span>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Parolni o'zgartirish"
              subtitle="8–72 belgi, kamida bitta harf va bitta raqam"
              icon={
                <div className="grid size-10 place-items-center rounded-xl bg-brand-500/12 text-brand-500">
                  <KeyRound className="size-5" />
                </div>
              }
            />
            <form onSubmit={submit} noValidate className="grid gap-4 p-5 sm:grid-cols-3">
              <TextField label="Joriy parol" type="password" autoComplete="current-password" {...form.field('currentPassword')} error={form.errors.currentPassword} />
              <TextField label="Yangi parol" type="password" autoComplete="new-password" {...form.field('newPassword')} error={form.errors.newPassword} />
              <TextField label="Takrorlang" type="password" autoComplete="new-password" {...form.field('confirmPassword')} error={form.errors.confirmPassword} />
              <div className="sm:col-span-3">
                <Button type="submit" loading={change.isPending} icon={KeyRound}>
                  Parolni yangilash
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader
              title="Tizim"
              icon={
                <div className="grid size-10 place-items-center rounded-xl bg-sky-500/12 text-sky-500">
                  {API_MODE === 'mock' ? <Database className="size-5" /> : <Server className="size-5" />}
                </div>
              }
              subtitle={API_MODE === 'mock' ? "Demo rejim: ma'lumotlar brauzeringizda saqlanmoqda" : 'Server bilan ulangan'}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="text-sm text-muted">
                API rejimi: <code className="rounded-md bg-surface-3 px-1.5 py-0.5 text-xs font-bold text-ink">{API_MODE}</code>
              </div>
              {API_MODE === 'mock' && (
                <Button variant="outline" icon={RotateCcw} onClick={onReset}>
                  Demo ma'lumotlarni tiklash
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-3 text-muted">
        <Icon className="size-4" />
      </span>
      <dt className="flex-1 text-sm text-muted">{label}</dt>
      <dd className="text-sm font-semibold">{value}</dd>
    </div>
  );
}
