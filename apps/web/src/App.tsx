import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Toaster, toast } from 'sonner';
import { ApiError, errorMessage } from '@/api';
import { AppShell } from '@/components/layout/AppShell';
import { Guard, HomeRedirect, RequireAuth } from '@/components/layout/Guards';
import { ConfirmHost } from '@/components/ui/ConfirmHost';
import LoginPage from '@/features/auth/LoginPage';
import NotFoundPage from '@/features/misc/NotFoundPage';
import { useApplyTheme } from '@/store/theme';

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'));
const ClientsPage = lazy(() => import('@/features/clients/ClientsPage'));
const ClientDetailPage = lazy(() => import('@/features/clients/ClientDetailPage'));
const MembershipsPage = lazy(() => import('@/features/memberships/MembershipsPage'));
const SchedulePage = lazy(() => import('@/features/schedule/SchedulePage'));
const AttendancePage = lazy(() => import('@/features/attendance/AttendancePage'));
const PaymentsPage = lazy(() => import('@/features/payments/PaymentsPage'));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage'));
const CatalogPage = lazy(() => import('@/features/catalog/CatalogPage'));
const StaffPage = lazy(() => import('@/features/staff/StaffPage'));
const AuditPage = lazy(() => import('@/features/audit/AuditPage'));
const PortalPage = lazy(() => import('@/features/portal/PortalPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
      retry: (count, e) => !(e instanceof ApiError && e.status < 500) && count < 2,
    },
  },
  mutationCache: new MutationCache({
    onError: (e, _vars, _ctx, mutation) => {
      if (!mutation.meta?.silent) toast.error(errorMessage(e));
    },
  }),
});

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <HomeRedirect /> },
      { path: 'dashboard', element: <Guard permission="dashboard.view"><DashboardPage /></Guard> },
      { path: 'clients', element: <Guard permission="clients.view"><ClientsPage /></Guard> },
      { path: 'clients/:id', element: <Guard permission="clients.view"><ClientDetailPage /></Guard> },
      { path: 'memberships', element: <Guard permission="memberships.view"><MembershipsPage /></Guard> },
      { path: 'schedule', element: <Guard permission="schedule.view"><SchedulePage /></Guard> },
      { path: 'attendance', element: <Guard permission="attendance.mark"><AttendancePage /></Guard> },
      { path: 'payments', element: <Guard permission="payments.view"><PaymentsPage /></Guard> },
      { path: 'reports', element: <Guard permission="reports.view"><ReportsPage /></Guard> },
      { path: 'catalog', element: <Guard permission="catalog.manage"><CatalogPage /></Guard> },
      { path: 'staff', element: <Guard permission="staff.manage"><StaffPage /></Guard> },
      { path: 'audit', element: <Guard permission="audit.view"><AuditPage /></Guard> },
      { path: 'portal', element: <Guard permission="portal.view"><PortalPage /></Guard> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  const theme = useApplyTheme();
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <RouterProvider router={router} />
        <ConfirmHost />
        <Toaster
          theme={theme}
          position="top-right"
          richColors
          closeButton
          toastOptions={{ className: 'font-sans !rounded-2xl !border-line', duration: 3500 }}
        />
      </MotionConfig>
    </QueryClientProvider>
  );
}
