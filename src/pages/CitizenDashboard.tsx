import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileStack,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getCitizenStats,
  getRecentActivity,
  listIssues,
  listNotifications,
} from '@/lib/api';
import { CATEGORIES, STATUS_FLOW, STATUS_META } from '@/lib/constants';
import type {
  CitizenStats,
  IssueWithMeta,
  Notification,
  StatusHistoryEntry,
} from '@/lib/types';
import { cn, formatDate, safeErrorMessage, timeAgo } from '@/lib/utils';
import { buttonStyles } from '@/components/ui/Button';
import { Select } from '@/components/ui/Form';
import {
  Card,
  EmptyState,
  Skeleton,
  StatCard,
  StatusBadge,
} from '@/components/ui/Primitives';
import { StatusHistoryList } from '@/components/issues/StatusTimeline';

export function CitizenDashboard() {
  const { user, profile, isOfficer } = useAuth();
  const [stats, setStats] = useState<CitizenStats | null>(null);
  const [issues, setIssues] = useState<IssueWithMeta[]>([]);
  const [activity, setActivity] = useState<StatusHistoryEntry[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      getCitizenStats(user.id),
      getRecentActivity(user.id, 5),
      listNotifications(user.id, 4),
    ])
      .then(([nextStats, nextActivity, nextNotifications]) => {
        if (!active) return;
        setStats(nextStats);
        setActivity(nextActivity);
        setNotifications(nextNotifications);
      })
      .catch((caught) => {
        if (active) setError(safeErrorMessage(caught, 'Could not load your dashboard.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setListLoading(true);
    listIssues({
      reporterId: user.id,
      status,
      category,
      pageSize: 5,
      sort: 'newest',
    })
      .then((result) => {
        if (active) setIssues(result.issues);
      })
      .catch(() => {
        if (active) setIssues([]);
      })
      .finally(() => {
        if (active) setListLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, status, category]);

  const firstName = (profile?.full_name ?? 'there').split(' ')[0];
  const unread = notifications.filter((item) => !item.is_read).length;
  const resolved = stats?.resolved ?? 0;
  const total = stats?.total ?? 0;
  const resolvedShare = total > 0 ? Math.round((resolved / total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-4xl bg-navy-sheen p-5 text-white shadow-card sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40" aria-hidden />
        <div
          className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-teal-500/15 blur-3xl"
          aria-hidden
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand-300">
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <h1 className="mt-2 text-[26px] font-extrabold leading-tight tracking-tight text-white sm:text-[34px]">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-white/80">
              Track your reports, see official updates and keep your neighbourhood visible to the
              city.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link
                to="/report"
                className={buttonStyles({
                  variant: 'secondary',
                  size: 'md',
                  className: 'rounded-xl bg-white text-navy-900 hover:bg-brand-50',
                })}
              >
                <Plus className="h-4 w-4" /> Report new issue
              </Link>
              <Link
                to="/community"
                className={buttonStyles({
                  variant: 'ghost',
                  size: 'md',
                  className: 'rounded-xl border border-white/15 text-slate-200 hover:bg-white/10 hover:text-white',
                })}
              >
                Browse community <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
            <div className="relative grid h-16 w-16 place-items-center">
              <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90" aria-hidden>
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="3.2"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke="rgb(var(--c-brand-400))"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray={`${(resolvedShare / 100) * 97.4} 97.4`}
                  className="transition-all duration-700 ease-out-expo"
                />
              </svg>
              <span className="absolute text-[13px] font-extrabold text-white">{resolvedShare}%</span>
            </div>
            <div>
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/70">
                Resolution rate
              </p>
              <p className="mt-1 text-[15px] font-extrabold text-white">
                {resolved} of {total} resolved
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/60">Your personal reporting record</p>
            </div>
          </div>
        </div>
      </section>

      {isOfficer ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand-200/70 bg-brand-50 px-4 py-3.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600/10 text-brand-700">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <p className="flex-1 text-[13px] font-medium text-brand-900">
            You are signed in with municipal access. The administrative console has the city-wide
            queue.
          </p>
          <Link to="/admin" className={buttonStyles({ size: 'sm', className: 'rounded-xl' })}>
            Open admin console <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <div className="stagger-children grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total reports"
          value={stats?.total ?? 0}
          icon={FileStack}
          loading={loading}
          hint="All complaints you filed"
        />
        <StatCard
          label="Pending review"
          value={stats?.pending ?? 0}
          icon={Clock3}
          tone="amber"
          loading={loading}
          hint="Reported or under review"
        />
        <StatCard
          label="In progress"
          value={stats?.inProgress ?? 0}
          icon={Wrench}
          tone="teal"
          loading={loading}
          hint="Verified, assigned or being fixed"
        />
        <StatCard
          label="Resolved"
          value={stats?.resolved ?? 0}
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
          hint="Closed with official updates"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-[15px] font-extrabold text-heading">My reports</h2>
              <p className="text-[12px] text-ink-muted">
                Filter by status or category to find a complaint.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                aria-label="Filter my reports by status"
                className="h-9 w-auto min-w-[132px] rounded-xl text-[12.5px]"
              >
                <option value="all">All statuses</option>
                {STATUS_FLOW.map((option) => (
                  <option key={option} value={option}>
                    {STATUS_META[option].label}
                  </option>
                ))}
              </Select>
              <Select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                aria-label="Filter my reports by category"
                className="h-9 w-auto min-w-[132px] rounded-xl text-[12.5px]"
              >
                <option value="all">All categories</option>
                {CATEGORIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.short}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {listLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
                  <Skeleton className="h-14 w-20" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          ) : issues.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={
                status === 'all' && category === 'all'
                  ? 'You have not reported anything yet'
                  : 'No reports with these filters'
              }
              description="Reporting a civic problem creates a public record that officers have to respond to."
              action={
                <Link to="/report" className={buttonStyles({ size: 'sm', className: 'rounded-xl' })}>
                  Report an Issue
                </Link>
              }
            />
          ) : (
            <ul
              key={`${status}|${category}`}
              className="animate-fade-up divide-y divide-slate-100"
            >
              {issues.map((issue) => {
                const meta = getCategory(issue.category);
                return (
                  <li
                    key={issue.id}
                    className="group flex gap-3 px-4 py-4 transition-colors hover:bg-slate-50/70 sm:px-5"
                  >
                    <span
                      className={cn(
                        'mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105',
                        meta.tint,
                      )}
                    >
                      <meta.icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/issues/${issue.id}`}
                          className="truncate text-[13.5px] font-extrabold text-heading transition-colors group-hover:text-brand-700"
                        >
                          {issue.title}
                        </Link>
                        <StatusBadge status={issue.status} size="sm" />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-muted">
                        <span className="font-mono">{issue.reference_number}</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {issue.location}
                        </span>
                        <span>{formatDate(issue.created_at)}</span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="h-3 w-3" /> {issue.supporters}
                        </span>
                      </div>
                    </div>
                    <Link
                      to={`/issues/${issue.id}`}
                      className="self-center rounded-xl p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700"
                      aria-label={`Open report ${issue.reference_number}`}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
            <Link
              to="/profile"
              className="text-[12.5px] font-bold text-brand-700 hover:underline"
            >
              View full reporting history
            </Link>
            <span className="text-[11.5px] text-ink-muted">Showing latest {issues.length}</span>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[13.5px] font-extrabold text-heading">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-brand-600">
                  <Bell className="h-3.5 w-3.5" />
                </span>
                Notifications
                {unread > 0 ? (
                  <span className="rounded-full bg-brand-sheen px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {unread}
                  </span>
                ) : null}
              </h2>
              <Link
                to="/notifications"
                className="text-[12px] font-bold text-brand-700 hover:underline"
              >
                View all
              </Link>
            </div>
            {loading ? (
              <div className="mt-4 space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : notifications.length === 0 ? (
              <p className="mt-4 rounded-xl bg-surface p-4 text-[12.5px] leading-relaxed text-ink-muted">
                No notifications yet. You will be alerted when an officer changes the status of one of
                your reports.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <Link
                      to={
                        notification.issue_id ? `/issues/${notification.issue_id}` : '/notifications'
                      }
                      className={cn(
                        'block rounded-xl px-3 py-2.5 text-[12.5px] leading-snug transition-all duration-200 hover:-translate-y-0.5',
                        notification.is_read
                          ? 'text-ink-soft hover:bg-slate-50'
                          : 'border border-brand-100 bg-brand-50/60 font-medium text-heading hover:bg-brand-50',
                      )}
                    >
                      <span className="flex gap-2">
                        {!notification.is_read ? (
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                        ) : null}
                        <span className="flex-1">{notification.message}</span>
                      </span>
                      <span className="mt-1 block pl-3.5 text-[11px] text-ink-muted">
                        {timeAgo(notification.created_at)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-[13.5px] font-extrabold text-heading">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-teal-50 text-teal-700">
                <Activity className="h-3.5 w-3.5" />
              </span>
              Recent complaint activity
            </h2>
            {loading ? (
              <div className="mt-4 space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : activity.length === 0 ? (
              <p className="mt-4 rounded-xl bg-surface p-4 text-[12.5px] leading-relaxed text-ink-muted">
                Status changes on your reports will appear here as a timeline.
              </p>
            ) : (
              <div className="mt-4">
                <StatusHistoryList entries={activity} />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function getCategory(value: string) {
  return CATEGORIES.find((item) => item.value === value) ?? CATEGORIES[0];
}
