import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MessageSquare,
  Percent,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import {
  getAllIssues,
  getRecentComments,
  listDepartments,
  listIssues,
  type FeedbackComment,
} from '@/lib/api';
import { buildAnalytics } from '@/lib/analytics';
import { CATEGORIES, STATUS_FLOW, STATUS_META, getCategory } from '@/lib/constants';
import type { Department, Issue, IssueWithMeta } from '@/lib/types';
import { cn, formatDate, formatNumber, safeErrorMessage, timeAgo } from '@/lib/utils';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Form';
import {
  Card,
  EmptyState,
  Skeleton,
  StatCard,
  StatusBadge,
} from '@/components/ui/Primitives';

const PAGE_SIZE = 8;

export function AdminDashboard() {
  const { profile, isAdmin } = useAuth();
  const toast = useToast();
  const departmentId = isAdmin ? undefined : profile?.department_id ?? undefined;
  const staffWithoutDepartment = !isAdmin && !profile?.department_id;

  const [issues, setIssues] = useState<Issue[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [feedback, setFeedback] = useState<FeedbackComment[]>([]);
  const [overviewLoading, setOverviewLoading] = useState(true);

  const [rows, setRows] = useState<IssueWithMeta[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [tableLoading, setTableLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [error, setError] = useState<string | null>(null);
  const canQueryTable = isAdmin || Boolean(profile?.department_id);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const [allIssues, departmentRows, comments] = await Promise.all([
        getAllIssues(),
        listDepartments(),
        getRecentComments(4),
      ]);
      setIssues(allIssues);
      setDepartments(departmentRows);
      setFeedback(comments);
      setError(null);
    } catch (caught) {
      setError(safeErrorMessage(caught, 'Could not load municipal statistics.'));
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(0);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!canQueryTable) {
      setRows([]);
      setTotal(0);
      setTableLoading(false);
      return;
    }
    let active = true;
    setTableLoading(true);
    listIssues({
      search,
      status,
      category,
      departmentId,
      page,
      pageSize: PAGE_SIZE,
      sort: 'updated',
    })
      .then((result) => {
        if (!active) return;
        setRows(result.issues);
        setTotal(result.total);
      })
      .catch((caught) => {
        if (!active) return;
        setRows([]);
        setTotal(0);
        toast.error('Could not load complaints', safeErrorMessage(caught));
      })
      .finally(() => {
        if (active) setTableLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, category, departmentId, page, canQueryTable]);

  const scopedIssues = useMemo(
    () =>
      isAdmin
        ? issues
        : issues.filter((issue) => issue.assigned_department === profile?.department_id),
    [issues, isAdmin, profile?.department_id],
  );

  const analytics = useMemo(
    () => buildAnalytics(scopedIssues, departments),
    [scopedIssues, departments],
  );
  const stats = analytics.stats;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-4xl bg-navy-sheen p-5 text-white shadow-card sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40" aria-hidden />
        <div
          className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-brand-200 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-400" aria-hidden />
              Municipal control room
            </span>
            <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-tight text-white sm:text-[34px]">
              {isAdmin ? 'City-wide overview' : 'Department overview'}
            </h1>
            <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-white/80">
              {isAdmin
                ? 'Review, verify and route every citizen report across the city.'
                : 'Work the queue assigned to your department and report progress back to citizens.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link
                to="/admin/analytics"
                className={buttonStyles({
                  variant: 'secondary',
                  size: 'sm',
                  className: 'rounded-xl bg-white text-navy-900 hover:bg-brand-50',
                })}
              >
                <BarChart3 className="h-4 w-4" /> Analytics
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void loadOverview()}
                loading={overviewLoading}
                className="rounded-xl border border-white/15 text-slate-200 hover:bg-white/10 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </Button>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur sm:gap-5 sm:p-4">
            <HeroMetric label="Open" value={stats.total - stats.resolved} icon={ClipboardList} />
            <HeroMetric label="Resolved" value={stats.resolved} icon={CheckCircle2} />
            <HeroMetric label="Rate" value={`${stats.resolutionRate}%`} icon={TrendingUp} />
          </div>
        </div>
      </section>

      {staffWithoutDepartment ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-[13px] text-amber-900">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <p className="flex-1">
            Your account is not linked to a department yet. Ask an administrator to set your department
            so assigned work orders appear here.
          </p>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
          {error}
        </div>
      ) : null}

      <div className="stagger-children grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Total reports" value={stats.total} icon={ClipboardList} loading={overviewLoading} />
        <StatCard label="Pending" value={stats.pending} icon={Clock3} tone="amber" loading={overviewLoading} hint="Reported or in review" />
        <StatCard label="Verified / assigned" value={stats.verified} icon={ShieldCheck} tone="violet" loading={overviewLoading} />
        <StatCard label="In progress" value={stats.inProgress} icon={Wrench} tone="brand" loading={overviewLoading} />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="emerald" loading={overviewLoading} />
        <StatCard label="Resolution rate" value={`${stats.resolutionRate}%`} icon={Percent} tone="teal" loading={overviewLoading} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-extrabold text-heading">Issues by category</h2>
              <p className="text-[12px] text-ink-muted">Complaint volume by civic service area.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
              {formatNumber(stats.total)} total
            </span>
          </div>
          <div className="mt-5 h-[240px] w-full">
            {overviewLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categories} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                    interval={0}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--chart-cursor)' }}
                    contentStyle={{
                      borderRadius: 14,
                      border: '1px solid var(--chart-tooltip-border)',
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      fontSize: 12,
                      color: 'var(--chart-tick)',
                      boxShadow: '0 18px 40px -28px rgba(0,0,0,0.5)',
                    }}
                  />
                  <Bar dataKey="count" name="Reports" fill="var(--chart-bar)" radius={[8, 8, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-extrabold text-heading">Department workload</h2>
          <p className="text-[12px] text-ink-muted">Assignment load and completion rate.</p>
          <div className="mt-4 space-y-3.5">
            {overviewLoading ? (
              Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)
            ) : analytics.departments.length === 0 ? (
              <p className="rounded-xl bg-surface p-4 text-[12.5px] text-ink-muted">
                No departments configured yet. Seed them with the provided SQL seed file.
              </p>
            ) : (
              analytics.departments.slice(0, 5).map((department) => (
                <div key={department.id} className="group">
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="truncate font-bold text-heading">{department.name}</span>
                    <span className="shrink-0 font-medium text-ink-muted">
                      {department.resolved}/{department.total}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-400 transition-all duration-700 ease-out-expo"
                      style={{ width: `${department.rate}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
          <Link
            to="/admin/analytics"
            className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-700 hover:underline"
          >
            Full department report <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-[15px] font-extrabold text-heading">Complaint management</h2>
            <p className="text-[12px] text-ink-muted">
              {formatNumber(total)} {total === 1 ? 'complaint' : 'complaints'} in this view
            </p>
          </div>
          <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search complaints…"
                className="h-9 rounded-xl pl-9 text-[12.5px] sm:w-52"
                aria-label="Search complaints"
              />
            </div>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(0);
              }}
              className="h-9 rounded-xl text-[12.5px]"
              aria-label="Filter by status"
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
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(0);
              }}
              className="h-9 rounded-xl text-[12.5px]"
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {tableLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No complaints match this view"
            description="Adjust the filters or wait for citizens to submit new reports."
          />
        ) : (
          <div className="no-scrollbar overflow-x-auto">
            <table
              key={`${page}|${status}|${category}|${search}`}
              className="w-full min-w-[720px] animate-fade-up text-left"
            >
              <thead>
                <tr className="border-b border-slate-100 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-muted">
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-3 py-3">Issue</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Department</th>
                  <th className="px-3 py-3">Reported</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((issue) => {
                  const categoryMeta = getCategory(issue.category);
                  const department = departments.find((item) => item.id === issue.assigned_department);
                  return (
                    <tr key={issue.id} className="group transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-[11.5px] font-semibold text-ink-muted">
                          {issue.reference_number}
                        </span>
                      </td>
                      <td className="max-w-[280px] px-3 py-3.5">
                        <Link
                          to={`/issues/${issue.id}`}
                          className="block truncate text-[13px] font-bold text-heading transition-colors group-hover:text-brand-700"
                        >
                          {issue.title}
                        </Link>
                        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
                          <categoryMeta.icon className="h-3 w-3" /> {categoryMeta.short} ·{' '}
                          {issue.location}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <StatusBadge status={issue.status} size="sm" />
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft">
                          <Building2 className="h-3.5 w-3.5 text-slate-400" />
                          {department?.name ?? 'Unassigned'}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-[12px] text-ink-muted">
                        {formatDate(issue.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/issues/${issue.id}`}
                          className="inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[12px] font-extrabold text-brand-700 transition hover:bg-brand-50"
                        >
                          Manage <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
          <p className="text-[12px] text-ink-muted">
            Page {page + 1} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              className="rounded-xl"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-xl"
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-heading">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-teal-50 text-teal-700">
                <MessageSquare className="h-3.5 w-3.5" />
              </span>
              Latest citizen feedback
            </h2>
            <p className="mt-1 text-[12px] text-ink-muted">
              Recent comments residents left on reports.
            </p>
          </div>
        </div>
        {overviewLoading ? (
          <div className="mt-4 space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : feedback.length === 0 ? (
          <p className="mt-4 rounded-xl bg-surface p-4 text-[12.5px] text-ink-muted">
            No citizen comments yet. Comments appear here as soon as residents start discussing reports.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {feedback.map((entry) => (
              <li
                key={entry.id}
                className="rounded-2xl border border-slate-100 bg-surface p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-extrabold text-heading">{entry.author_name}</span>
                  <span className="text-[11px] text-ink-muted">{timeAgo(entry.created_at)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-soft">
                  {entry.content}
                </p>
                {entry.issue ? (
                  <Link
                    to={`/issues/${entry.issue.id}`}
                    className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-bold text-brand-700 hover:underline"
                  >
                    {entry.issue.reference_number} · {entry.issue.title.slice(0, 40)}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <p className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-[12px] text-ink-muted">
        <ShieldCheck className="h-4 w-4 shrink-0 text-slate-400" />
        Role-based access is enforced in PostgreSQL. Citizens cannot change official statuses, and
        department staff only receive work orders assigned to their own department.
      </p>
    </div>
  );
}

function HeroMetric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: typeof ClipboardList;
}) {
  return (
    <div className="min-w-[74px]">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/10 text-brand-200">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <p className="mt-1.5 text-[18px] font-extrabold leading-none text-white sm:text-[22px]">
        {value}
      </p>
      <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>
    </div>
  );
}
