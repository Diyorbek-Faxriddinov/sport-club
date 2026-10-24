import { ROLE_LABELS } from '@sportklub/shared';
import { LogOut } from 'lucide-react';
import { motion } from 'motion/react';
import { NavLink, useLocation } from 'react-router';
import { API_MODE } from '@/api';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';
import { navFor } from '@/lib/navigation';
import { useAuth, useCurrentUser } from '@/store/auth';
import { Logo } from './Logo';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCurrentUser();
  const logout = useAuth((s) => s.logout);
  const { pathname } = useLocation();
  const items = navFor(user.role);
  const sections = [...new Set(items.map((i) => i.section))];

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-5">
        <Logo />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4" aria-label="Asosiy menyu">
        {sections.map((section) => (
          <div key={section}>
            <div className="mb-1.5 px-3 text-[10px] font-bold tracking-[0.16em] text-subtle uppercase">{section}</div>
            <ul className="space-y-0.5">
              {items
                .filter((i) => i.section === section)
                .map((item) => {
                  const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={onNavigate}
                        className={cn(
                          'group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
                          active ? 'text-ink' : 'text-muted hover:bg-surface-2 hover:text-ink',
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="sidebar-active"
                            className="absolute inset-0 rounded-xl border border-line bg-surface shadow-[0_1px_3px_rgba(16,24,40,0.08)] dark:bg-surface-2"
                            transition={{ type: 'spring', bounce: 0.18, duration: 0.5 }}
                          />
                        )}
                        {active && (
                          <motion.span layoutId="sidebar-bar" className="absolute top-2 bottom-2 -left-3 w-1 rounded-r-full bg-brand-gradient" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />
                        )}
                        <item.icon
                          className={cn('relative size-[18px] transition-transform duration-300 group-hover:scale-110', active ? 'text-brand-500' : 'text-subtle group-hover:text-ink')}
                          strokeWidth={2.2}
                        />
                        <span className="relative">{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>

      {API_MODE === 'mock' && (
        <div className="mx-4 mb-3 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/8 px-3 py-2 text-[11px] leading-snug text-amber-700 dark:text-amber-300">
          <b>Demo rejim.</b> Ma'lumotlar brauzeringizda saqlanadi.
        </div>
      )}

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl p-2">
          <Avatar name={user.fullName} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{user.fullName}</div>
            <div className="truncate text-xs text-subtle">{ROLE_LABELS[user.role]}</div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Chiqish"
            aria-label="Chiqish"
            className="grid size-9 place-items-center rounded-lg text-subtle transition hover:bg-rose-500/10 hover:text-rose-500"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
