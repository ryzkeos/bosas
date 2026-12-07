import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Logo } from './components/common/logo';
import { AppLayout } from './layouts/app_layout';
import { AuthLayout } from './layouts/auth_layout';
import { LoginPage } from './pages/login_page';
import { NotFoundPage } from './pages/not_found_page';
import { use_auth } from './state/auth_context';
import type { UserRole } from './types';
import './app.css';

const lazy_page = <T extends string>(loader: () => Promise<Record<T, React.ComponentType>>, name: T) =>
  lazy(() => loader().then((module) => ({ default: module[name] })));

const DashboardPage = lazy_page(() => import('./pages/dashboard_page'), 'DashboardPage');
const DeskPage = lazy_page(() => import('./pages/desk_page'), 'DeskPage');
const PaymentPage = lazy_page(() => import('./pages/payment_page'), 'PaymentPage');
const QueuesPage = lazy_page(() => import('./pages/queues_page'), 'QueuesPage');
const DoctorsPage = lazy_page(() => import('./pages/doctors_page'), 'DoctorsPage');
const StaffPage = lazy_page(() => import('./pages/staff_page'), 'StaffPage');
const ProfilePage = lazy_page(() => import('./pages/profile_page'), 'ProfilePage');
const BoardPage = lazy_page(() => import('./pages/board_page'), 'BoardPage');

function BootScreen() {
  return (
    <div className="boot_screen" role="status" aria-label="Loading">
      <Logo size="large" />
    </div>
  );
}

function RequireAuth() {
  const { user, ready } = use_auth();
  const location = useLocation();
  if (!ready) return <BootScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <AppLayout />;
}

function PublicOnly() {
  const { user, ready } = use_auth();
  if (!ready) return <BootScreen />;
  if (user) return <Navigate to="/" replace />;
  return <AuthLayout />;
}

function RoleRoute({ roles }: { roles: UserRole[] }) {
  const { user } = use_auth();
  if (!user || !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function App() {
  return (
    <Routes>
      <Route
        path="/board"
        element={
          <Suspense fallback={<BootScreen />}>
            <BoardPage />
          </Suspense>
        }
      />
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route index element={<DashboardPage />} />
        <Route element={<RoleRoute roles={['admin', 'desk']} />}>
          <Route path="/desk" element={<DeskPage />} />
        </Route>
        <Route element={<RoleRoute roles={['admin', 'cashier']} />}>
          <Route path="/payment" element={<PaymentPage />} />
        </Route>
        <Route path="/queues" element={<QueuesPage />} />
        <Route element={<RoleRoute roles={['admin']} />}>
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/staff" element={<StaffPage />} />
        </Route>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
