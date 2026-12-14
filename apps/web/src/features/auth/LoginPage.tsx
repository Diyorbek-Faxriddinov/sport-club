import type { Role } from '@sportklub/shared';
import { loginSchema, ROLE_LABELS } from '@sportklub/shared';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  ChartColumn,
  CircleHelp,
  ClipboardCheck,
  Crown,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  IdCard,
  Lock,
  ShieldCheck,
  TrendingUp,
  User,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { api, errorMessage } from '@/api';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { Grain, WaveLines } from '@/components/ui/Decor';
import { TextField } from '@/components/ui/Field';
import { ProgressRing } from '@/components/ui/Progress';
import { useZodForm } from '@/hooks/useZodForm';
import { cn } from '@/lib/cn';
import { homePath } from '@/lib/navigation';
import { useAuth } from '@/store/auth';

const DEMO: { role: Role; username: string; password: string; icon: LucideIcon }[] = [
  { role: 'admin', username: 'admin', password: 'admin123', icon: ShieldCheck },
  { role: 'coach', username: 'murabbiy', password: 'murabbiy123', icon: Dumbbell },
  { role: 'owner', username: 'egasi', password: 'egasi123', icon: Crown },
  { role: 'accountant', username: 'buxgalter', password: 'buxgalter123', icon: Briefcase },
  { role: 'client', username: 'mijoz', password: 'mijoz123', icon: UserRound },
];

const FEATURES = [
  { icon: IdCard, label: 'Abonementlar' },
  { icon: CalendarDays, label: 'Jadval' },
  { icon: ClipboardCheck, label: 'Davomat' },
  { icon: ChartColumn, label: 'Hisobotlar' },
];

const EASE = [0.16, 1, 0.3, 1] as const;

export default function LoginPage() {
  const { token, user, setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const form = useZodForm(loginSchema, { username: '', password: '' });

  const login = useMutation({
    mutationFn: api.auth.login,
    meta: { silent: true },
    onSuccess: (session) => {
      setSession(session);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/login' ? from : homePath(session.user.role), { replace: true });
    },
    onError: (e) => {
      setError(errorMessage(e));
      setShake((s) => s + 1);
    },
  });

  if (token && user) return <Navigate to={homePath(user.role)} replace />;

  const submit = form.submit((data) => {
    setError(null);
    login.mutate(data);
  });

  const demo = (d: (typeof DEMO)[number]) => {
    form.reset({ username: d.username, password: d.password });
    setError(null);
    login.mutate({ username: d.username, password: d.password });
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      {/* ─────────── Chap: brend paneli ─────────── */}
      <section className="relative hidden overflow-hidden bg-[#070a10] text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 -left-32 size-[520px] animate-blob rounded-full bg-[#ff5b1f]/40 blur-[110px]" />
          <div className="absolute top-1/3 -right-40 size-[460px] animate-blob rounded-full bg-[#ff2e63]/30 blur-[110px] [animation-delay:-6s]" />
          <div className="absolute -bottom-40 left-1/4 size-[420px] animate-blob rounded-full bg-[#6366f1]/30 blur-[110px] [animation-delay:-12s]" />
          {/* Oqim chiziqlari — harakat va tezlik ramzi; chetlarga qarab so'nadi */}
          <div className="absolute inset-x-0 bottom-0 h-[34%] opacity-80 [mask-image:linear-gradient(to_right,transparent,black_25%,black_85%,transparent)]">
            <WaveLines className="text-white" strokeWidth={1.4} delay={0.4} />
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.08),transparent_55%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.55))]" />
          <Grain className="opacity-30" />
        </div>

        <div className="relative z-10 flex flex-1 flex-col p-12 xl:p-16">
          <Logo light />

          <div className="my-auto max-w-xl py-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 backdrop-blur"
            >
              <Flame className="size-3.5 text-[#ff7a2f]" />
              Sport klublari uchun zamonaviy boshqaruv
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.08, ease: EASE }}
              className="font-display text-5xl leading-[1.05] font-bold tracking-tight xl:text-6xl"
            >
              Har bir mashg'ulot —<br />
              <span className="text-gradient">hisobda.</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18, ease: EASE }}
              className="mt-6 max-w-md text-[15px] leading-relaxed text-white/60"
            >
              Mijozlar, abonementlar, jadval, davomat va to'lovlar — barchasi bitta oynada. Klubingiz qanday ishlayotganini real vaqtda ko'ring.
            </motion.p>

            <motion.div
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.35 } } }}
              className="mt-10 flex flex-wrap gap-2.5"
            >
              {FEATURES.map((f) => (
                <motion.span
                  key={f.label}
                  variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm font-semibold text-white/85"
                >
                  <f.icon className="size-4 text-[#ff7a2f]" />
                  {f.label}
                </motion.span>
              ))}
            </motion.div>
          </div>

          <p className="text-xs text-white/35">© {new Date().getFullYear()} Sport Klub. Barcha huquqlar himoyalangan.</p>
        </div>

        {/* Suzuvchi kartochkalar */}
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-[44%] 2xl:block">
          <FloatCard className="top-[16%] right-14 [--r:3deg]" delay={0.5}>
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <TrendingUp className="size-5" />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-white/50">Oylik tushum</div>
                <div className="font-display text-lg font-semibold">48,6 mln</div>
              </div>
              <span className="ml-3 rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300">+18%</span>
            </div>
            <div className="mt-3 flex h-10 items-end gap-1.5">
              {[38, 52, 44, 66, 58, 80, 72, 94].map((h, i) => (
                <motion.div
                  key={i}
                  className="w-3.5 rounded-sm bg-gradient-to-t from-[#ff5b1f] to-[#ff2e63]"
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{ delay: 0.9 + i * 0.06, duration: 0.6, ease: EASE }}
                />
              ))}
            </div>
          </FloatCard>
          <FloatCard className="top-[46%] right-[46%] [--r:-4deg]" delay={0.7} slow>
            <div className="flex items-center gap-4">
              <ProgressRing value={0.87} size={64} stroke={7}>
                <span className="font-display text-sm font-semibold">87%</span>
              </ProgressRing>
              <div>
                <div className="text-[11px] font-semibold text-white/50">Bugungi davomat</div>
                <div className="mt-0.5 text-sm font-bold">42 / 48 a'zo</div>
              </div>
            </div>
          </FloatCard>
          <FloatCard className="right-16 bottom-[16%] [--r:2deg]" delay={0.9}>
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {['#ff7a2f', '#6366f1', '#10b981', '#f59e0b'].map((c) => (
                  <span key={c} className="size-8 rounded-full border-2 border-[#121822]" style={{ background: c }} />
                ))}
              </div>
              <div>
                <div className="text-[11px] font-semibold text-white/50">Faol a'zolar</div>
                <div className="font-display text-lg font-semibold">214</div>
              </div>
            </div>
          </FloatCard>
        </div>
      </section>

      {/* ─────────── O'ng: forma ─────────── */}
      <section className="relative flex flex-col">
        <div className="flex items-center justify-between p-5 sm:p-8">
          <Logo className="lg:invisible" />
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="w-full max-w-[400px]">
            <h2 className="font-display text-[28px] font-semibold tracking-tight">Xush kelibsiz</h2>
            <p className="mt-2 text-sm text-muted">Davom etish uchun tizimga kiring.</p>

            <motion.form
              onSubmit={submit}
              noValidate
              animate={shake ? { x: shake % 2 ? [0, -10, 10, -6, 6, 0] : [0, 10, -10, 6, -6, 0] } : undefined}
              transition={{ duration: 0.45 }}
              className="mt-8 space-y-4"
            >
              <TextField
                label="Login"
                icon={User}
                autoComplete="username"
                placeholder="masalan, admin"
                autoFocus
                {...form.field('username')}
                error={form.errors.username}
              />
              <div className="relative">
                <TextField
                  label="Parol"
                  icon={Lock}
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="[&_input]:pr-11"
                  {...form.field('password')}
                  error={form.errors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  className="absolute top-[30px] right-2 grid size-9 place-items-center rounded-lg text-subtle hover:text-ink"
                >
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    role="alert"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] font-medium text-rose-600 dark:text-rose-300">{error}</div>
                  </motion.div>
                )}
              </AnimatePresence>

              <Button type="submit" size="lg" className="w-full" loading={login.isPending} iconRight={ArrowRight}>
                Kirish
              </Button>
            </motion.form>

            <div className="my-7 flex items-center gap-3 text-xs font-semibold text-subtle">
              <span className="h-px flex-1 bg-line" />
              yoki demo rol bilan kiring
              <span className="h-px flex-1 bg-line" />
            </div>

            <motion.div
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.25 } } }}
              className="flex flex-wrap gap-2"
            >
              {DEMO.map((d) => (
                <motion.button
                  key={d.role}
                  type="button"
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  disabled={login.isPending}
                  onClick={() => demo(d)}
                  className="group flex grow items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-brand-500/50 hover:bg-brand-500/5 disabled:opacity-60"
                >
                  <span className="grid size-8 place-items-center rounded-lg bg-surface-3 text-muted transition-colors group-hover:bg-brand-500 group-hover:text-white">
                    <d.icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold whitespace-nowrap">{ROLE_LABELS[d.role]}</span>
                    <span className="block truncate text-[11px] text-subtle">{d.username}</span>
                  </span>
                </motion.button>
              ))}
            </motion.div>

            {/* Nilsen H10: yordam — parolni unutgan foydalanuvchi nima qilishini biladi */}
            <p className="mt-6 flex items-start gap-2 rounded-xl bg-surface-2 px-3.5 py-3 text-[13px] text-muted">
              <CircleHelp className="mt-0.5 size-4 shrink-0 text-subtle" />
              <span>
                Parolni unutdingizmi? Administrator <b className="text-ink">Xodimlar</b> bo'limida yangi parol o'rnatib beradi. Kirgandan keyin parolni{' '}
                <b className="text-ink">Sozlamalar</b>da o'zgartiring.
              </span>
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

function FloatCard({ className, delay, slow, children }: { className?: string; delay: number; slow?: boolean; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      className={cn('absolute', className)}
    >
      <div className={cn('rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-2xl backdrop-blur-xl', slow ? 'animate-float-slow' : 'animate-float')}>
        {children}
      </div>
    </motion.div>
  );
}
