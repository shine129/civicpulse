import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import type { Role } from '@/lib/types';
import { buttonStyles } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Primitives';

export function FullPageLoader({ label = 'Loading your workspace…' }: { label?: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-3 text-sm text-ink-muted">
        <Spinner className="h-6 w-6" />
        {label}
      </div>
    </div>
  );
}

export function AccessDenied() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-600">
        <LockKeyhole className="h-7 w-7" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-heading">Access restricted</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        This area is reserved for municipal administrators and department staff. If you believe you
        should have access, ask an administrator to update your role.
      </p>
      <Link to="/dashboard" className={buttonStyles({ className: 'mt-6' })}>
        Back to my dashboard
      </Link>
    </div>
  );
}

export function RequireAuth({ roles, children }: { roles?: Role[]; children?: ReactNode }) {
  const { configured, loading, user, profile } = useAuth();
  const location = useLocation();

  if (!configured) return <Navigate to="/setup" replace />;
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;

  if (roles && roles.length > 0) {
    if (!profile) return <FullPageLoader label="Checking your permissions…" />;
    if (!roles.includes(profile.role)) return <AccessDenied />;
  }

  return <>{children ?? <Outlet />}</>;
}
