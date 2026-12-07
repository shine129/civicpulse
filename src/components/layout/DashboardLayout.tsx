import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Crown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Users,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';
import { Logo } from '@/components/Logo';
import { Avatar } from '@/components/ui/Primitives';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ROLE_LABEL } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { FullPageLoader } from './RequireAuth';
import { PageTransition } from './PageTransition';

interface SidebarLink {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  badge?: number;
}

export function DashboardLayout() {
  const { profile, user, signOut, isOfficer, isSuperAdmin } = useAuth();
  const unread = useUnreadNotifications();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const links: SidebarLink[] = [
    ...(isSuperAdmin
      ? [{ to: '/super-admin', label: 'Super Admin', icon: Crown, end: true } as SidebarLink]
      : []),
    ...(isOfficer
      ? [
          { to: '/admin', label: 'Admin Overview', icon: ShieldCheck, end: true },
          { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
          { to: '/community', label: 'Community Issues', icon: Users },
          { to: '/report', label: 'Report an Issue', icon: Plus },
          { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
          { to: '/profile', label: 'My Profile', icon: UserRound },
        ]
      : [
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/report', label: 'Report an Issue', icon: Plus },
        { to: '/community', label: 'Community Issues', icon: Users },
          { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
          { to: '/profile', label: 'My Profile', icon: UserRound },
        ]),
  ];

  async function handleSignOut() {
    try {
      await signOut();
      navigate('/');
      toast.success('Signed out');
    } catch {
      toast.error('Could not sign out', 'Please try again.');
    }
  }

  const sidebar = (
    <div className="relative flex h-full flex-col overflow-hidden bg-navy-sheen text-white/80">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40" aria-hidden />
      <div
        className="pointer-events-none absolute -right-16 top-10 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl"
        aria-hidden
      />

      <div className="relative flex h-16 items-center justify-between px-5">
        <Logo variant="light" />
        <button
          type="button"
          className="rounded-xl p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Dashboard" className="relative mt-3 flex-1 space-y-1 px-3">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[13.5px] font-semibold transition-all duration-200',
                isActive
                  ? 'bg-white/10 text-white shadow-inner-line'
                  : 'text-white/70 hover:translate-x-0.5 hover:bg-white/5 hover:text-white',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    'grid h-8 w-8 place-items-center rounded-xl transition-all duration-200',
                    isActive
                      ? 'bg-brand-sheen text-white shadow-glow-sm'
                      : 'bg-white/5 text-white/80 group-hover:bg-white/10 group-hover:text-brand-200',
                  )}
                >
                  <link.icon className="h-4 w-4" />
                </span>
                <span className="flex-1">{link.label}</span>
                {link.badge ? (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-400 px-1 text-[10px] font-extrabold text-navy-950">
                    {link.badge > 9 ? '9+' : link.badge}
                  </span>
                ) : null}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="relative m-3 rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <Avatar name={profile?.full_name ?? user?.email} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold text-white">
              {profile?.full_name ?? 'CivicPulse member'}
            </p>
            <p className="truncate text-[10.5px] font-bold uppercase tracking-[0.1em] text-brand-300">
              {profile ? ROLE_LABEL[profile.role] : 'Citizen'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/5 py-2 text-[11.5px] font-bold text-white/80 transition hover:bg-white/10 hover:text-white active:scale-[0.99]"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{sidebar}</aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 animate-fade-in bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slide-in-left shadow-card-hover">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-slate-200/60 bg-card/80 px-3 backdrop-blur-xl sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-xl p-2 text-heading transition hover:bg-slate-100 active:scale-95 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden text-[13px] font-bold text-heading sm:block">
            {isOfficer ? 'Municipal Officer Console' : 'Citizen Workspace'}
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle size="sm" />
            <Link
              to="/notifications"
              className="relative rounded-xl p-2.5 text-ink-soft transition hover:bg-slate-100 hover:text-heading"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unread > 0 ? (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand-sheen px-1 text-[10px] font-extrabold text-white ring-2 ring-card">
                  {unread > 9 ? '9+' : unread}
                </span>
              ) : null}
            </Link>
            <Link
              to="/report"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-sheen px-3 text-[12.5px] font-bold text-white shadow-glow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-glow active:scale-[0.97]"
            >
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">New report</span>
            </Link>
          </div>
        </header>

        <main
          id="main"
          className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8"
        >
          <Suspense fallback={<FullPageLoader />}>
            <PageTransition>
              <Outlet />
            </PageTransition>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
