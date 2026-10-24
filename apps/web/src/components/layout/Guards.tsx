import type { Permission } from '@sportklub/shared';
import { can } from '@sportklub/shared';
import { ShieldX } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useMe } from '@/api/hooks';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { homePath } from '@/lib/navigation';
import { useAuth } from '@/store/auth';

/** Kirmagan foydalanuvchini /login ga yo'naltiradi va profilni serverdan yangilaydi */
export function RequireAuth({ children }: { children: ReactNode }) {
  const token = useAuth((s) => s.token);
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const location = useLocation();
  const me = useMe(!!token);

  useEffect(() => {
    if (me.data) setUser(me.data);
  }, [me.data, setUser]);

  if (!token || !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

export function HomeRedirect() {
  const user = useAuth((s) => s.user);
  return <Navigate to={user ? homePath(user.role) : '/login'} replace />;
}

export function Forbidden() {
  const user = useAuth((s) => s.user);
  return (
    <EmptyState
      className="py-24"
      icon={ShieldX}
      title="Bu bo'limga ruxsatingiz yo'q"
      description="Rolingiz uchun bu sahifa yopiq. Kerak bo'lsa administratorga murojaat qiling."
      action={
        <Link to={user ? homePath(user.role) : '/login'}>
          <Button variant="outline">Bosh sahifaga qaytish</Button>
        </Link>
      }
    />
  );
}

/** Sahifani ruxsat bo'yicha himoyalaydi (server ham alohida tekshiradi) */
export function Guard({ permission, children }: { permission: Permission; children: ReactNode }) {
  const role = useAuth((s) => s.user?.role);
  return can(role, permission) ? <>{children}</> : <Forbidden />;
}
