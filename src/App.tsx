import { lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { RequireAuth } from '@/components/layout/RequireAuth';
import { Home } from '@/pages/Home';
import { CommunityIssues } from '@/pages/CommunityIssues';
import { IssueDetails } from '@/pages/IssueDetails';
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';
import { ForgotPassword } from '@/pages/ForgotPassword';
import { ResetPassword } from '@/pages/ResetPassword';
import { CitizenDashboard } from '@/pages/CitizenDashboard';
import { ReportIssue } from '@/pages/ReportIssue';
import { Notifications } from '@/pages/Notifications';
import { Profile } from '@/pages/Profile';
import { Setup } from '@/pages/Setup';
import { InfoPage } from '@/pages/Info';
import { NotFound } from '@/pages/NotFound';

// Chart-heavy pages are split so the first visit stays light.
const AdminDashboard = lazy(() =>
  import('@/pages/AdminDashboard').then((module) => ({ default: module.AdminDashboard })),
);
const Analytics = lazy(() =>
  import('@/pages/Analytics').then((module) => ({ default: module.Analytics })),
);
const SuperAdmin = lazy(() =>
  import('@/pages/SuperAdmin').then((module) => ({ default: module.SuperAdmin })),
);

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.slice(1));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/community" element={<CommunityIssues />} />
          <Route path="/issues/:id" element={<IssueDetails />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/about" element={<InfoPage />} />
          <Route path="/contact" element={<InfoPage />} />
          <Route path="/privacy" element={<InfoPage />} />
          <Route path="/terms" element={<InfoPage />} />
        </Route>

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route element={<RequireAuth />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<CitizenDashboard />} />
            <Route path="/report" element={<ReportIssue />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route element={<RequireAuth roles={['admin', 'staff', 'super_admin']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/analytics" element={<Analytics />} />
          </Route>
        </Route>

        {/* The exclusive console. The route guard is only the first check — the
            page's data comes from an RPC that re-authorises in the database. */}
        <Route element={<RequireAuth roles={['super_admin']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/super-admin" element={<SuperAdmin />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
