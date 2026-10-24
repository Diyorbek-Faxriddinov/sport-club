import { useCurrentUser } from '@/store/auth';
import { AdminDashboard } from './AdminDashboard';
import { CoachDashboard } from './CoachDashboard';

export default function DashboardPage() {
  const user = useCurrentUser();
  return user.role === 'coach' ? <CoachDashboard /> : <AdminDashboard />;
}
