import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Crown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';
import { Logo } from '@/components/Logo';
import { Avatar } from '@/components/ui/Primitives';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { buttonStyles } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { ScrollProgress } from '@/components/effects/ScrollProgress';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/community', label: 'Community Issues' },
  { to: '/#how-it-works', label: 'How it works' },
  { to: '/about', label: 'About' },
];

export function Navbar() {
  const { user, profile, signOut, configured } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const unread = useUnreadNotifications();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  async function handleSignOut() {
    try {
      await signOut();
      toast.success('Signed out', 'You have been signed out of CivicPulse.');
      navigate('/');
    } catch {
      toast.error('Could not sign out', 'Please try again.');
    }
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-300',
        scrolled
          ? 'glass-bar shadow-[0_10px_30px_-24px_rgb(var(--shadow-rgb)/0.5)]'
          : 'border-b border-transparent bg-card/60 backdrop-blur-md',
      )}
    >
      <div className="container-page flex h-16 items-center justify-between gap-3 sm:h-[68px]">
        <div className="flex items-center gap-8">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'relative rounded-xl px-3 py-2 text-[13.5px] font-semibold transition-all duration-200 after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-[2px] after:origin-left after:scale-x-0 after:rounded-full after:bg-brand-sheen after:transition-transform after:duration-300 hover:text-heading hover:after:scale-x-100',
                    isActive && link.to !== '/#how-it-works'
                      ? 'text-brand-800 after:scale-x-100'
                      : 'text-ink-soft',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          {user ? (
            <>
              <Link
                to="/notifications"
                className="relative rounded-xl border border-transparent p-2.5 text-ink-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-200 hover:bg-card hover:text-heading hover:shadow-soft"
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unread > 0 ? (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand-sheen px-1 text-[10px] font-extrabold text-white ring-2 ring-card">
                    {unread > 9 ? '9+' : unread}
                  </span>
                ) : null}
              </Link>
              <Link to="/report" className={buttonStyles({ size: 'sm', className: 'rounded-xl' })}>
                <Plus className="h-4 w-4" /> Report an Issue
              </Link>
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-card py-1.5 pl-1.5 pr-2.5 text-[13px] font-bold text-heading shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
                >
                  <Avatar name={profile?.full_name ?? user.email} size="sm" />
                  <span className="max-w-[110px] truncate">{profile?.full_name ?? 'Account'}</span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 text-slate-400 transition-transform duration-200',
                      menuOpen && 'rotate-180',
                    )}
                  />
                </button>
                {menuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 animate-slide-in overflow-hidden rounded-2xl border border-slate-200/80 bg-card p-1.5 shadow-card-hover"
                  >
                    <div className="px-2.5 py-2">
                      <p className="truncate text-[13px] font-bold text-heading">
                        {profile?.full_name ?? 'CivicPulse member'}
                      </p>
                      <p className="truncate text-[11.5px] text-ink-muted">
                        {profile?.email ?? user.email}
                      </p>
                    </div>
                    <div className="my-1 h-px bg-slate-100" />
                    <MenuItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
                    <MenuItem to="/profile" icon={UserRound} label="Profile & history" />
                    {profile && ['admin', 'staff', 'super_admin'].includes(profile.role) ? (
                      <MenuItem to="/admin" icon={ShieldCheck} label="Admin console" />
                    ) : null}
                    {profile?.role === 'super_admin' ? (
                      <MenuItem to="/super-admin" icon={Crown} label="Super Admin" />
                    ) : null}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      role="menuitem"
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
                Sign in
              </Link>
              <Link
                to={configured ? '/register' : '/setup'}
                className={buttonStyles({ size: 'sm', className: 'rounded-xl' })}
              >
                Get started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 lg:hidden">
          <ThemeToggle size="sm" />
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="rounded-xl p-2 text-heading transition hover:bg-slate-100"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="animate-slide-in border-t border-slate-200/70 bg-card px-4 pb-6 pt-3 shadow-card lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded-xl px-3 py-3 text-sm font-semibold text-ink-soft transition active:scale-[0.99] hover:bg-slate-100 hover:text-heading"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {user ? (
              <>
                <Link to="/dashboard" className={buttonStyles({ variant: 'outline', size: 'md' })}>
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                <Link to="/report" className={buttonStyles({ size: 'md' })}>
                  <Plus className="h-4 w-4" /> Report an Issue
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className={buttonStyles({
                    variant: 'ghost',
                    size: 'md',
                    className: 'text-red-600 hover:bg-red-50',
                  })}
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={buttonStyles({ variant: 'outline', size: 'md' })}>
                  Sign in
                </Link>
                <Link
                  to={configured ? '/register' : '/setup'}
                  className={buttonStyles({ size: 'md' })}
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
      <ScrollProgress />
    </header>
  );
}

function MenuItem({
  to,
  icon: Icon,
  label,
}: {
  to: string;
  icon: typeof LayoutDashboard;
  label: string;
}) {
  return (
    <Link
      to={to}
      role="menuitem"
      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold text-ink-soft transition hover:bg-slate-100 hover:text-heading"
    >
      <Icon className="h-4 w-4" /> {label}
    </Link>
  );
}
