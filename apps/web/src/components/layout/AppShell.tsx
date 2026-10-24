import { Menu, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Suspense, useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Feedback';
import { navFor } from '@/lib/navigation';
import { useCurrentUser } from '@/store/auth';
import { CommandPalette } from './CommandPalette';
import { Logo } from './Logo';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';

export function PageLoader() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}

export function AppShell() {
  const user = useCurrentUser();
  const location = useLocation();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const current = navFor(user.role).find((n) => location.pathname.startsWith(n.to));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.title = current ? `${current.label} · Sport Klub` : 'Sport Klub';
    window.scrollTo({ top: 0 });
  }, [location.pathname, current]);

  return (
    <div className="min-h-dvh lg:pl-[264px]">
      {/* Kompyuter: doimiy yon panel */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-line bg-surface/70 backdrop-blur-xl lg:block">
        <Sidebar />
      </aside>

      {/* Mobil: chiquvchi panel */}
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', bounce: 0.1, duration: 0.45 }}
              className="absolute inset-y-0 left-0 w-[284px] max-w-[85vw] border-r border-line bg-surface shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setDrawer(false)}
                aria-label="Menyuni yopish"
                className="absolute top-6 right-4 z-10 grid size-9 place-items-center rounded-xl text-subtle hover:bg-surface-3"
              >
                <X className="size-4" />
              </button>
              <Sidebar onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <header className="sticky top-0 z-20 border-b border-line/70 bg-bg/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Menyu" className="grid size-10 place-items-center rounded-xl border border-line bg-surface lg:hidden">
            <Menu className="size-5" />
          </button>
          <Logo compact className="lg:hidden" />

          <button
            type="button"
            onClick={() => setPalette(true)}
            className="ml-auto flex h-10 w-10 items-center justify-center gap-2.5 rounded-xl border border-line bg-surface text-sm text-subtle transition hover:border-subtle/50 hover:text-muted sm:w-72 sm:justify-start sm:px-3.5 lg:ml-0"
          >
            <Search className="size-4 shrink-0" />
            <span className="hidden flex-1 text-left sm:block">Tezkor qidiruv…</span>
            <kbd className="hidden rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold sm:block">Ctrl K</kbd>
          </button>

          <div className="flex items-center gap-2 lg:ml-auto">
            <ThemeToggle />
            <Link to="/settings" className="hidden rounded-xl transition hover:opacity-85 sm:block" aria-label="Profil sozlamalari">
              <Avatar name={user.fullName} size="sm" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <motion.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </motion.div>
      </main>

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
