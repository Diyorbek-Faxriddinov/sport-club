import type { AuthSession, Permission, User } from '@sportklub/shared';
import { can } from '@sportklub/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  user: User | null;
  setSession: (session: AuthSession) => void;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: ({ token, user }) => set({ token, user }),
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: 'sportklub.auth' },
  ),
);

/** Joriy foydalanuvchi (himoyalangan sahifalarda doim mavjud). */
export function useCurrentUser(): User {
  const user = useAuth((s) => s.user);
  if (!user) throw new Error('useCurrentUser: foydalanuvchi yo‘q');
  return user;
}

export function useCan(permission: Permission): boolean {
  return useAuth((s) => can(s.user?.role, permission));
}
