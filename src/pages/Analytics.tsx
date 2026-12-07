import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
  Clock3,
  MapPin,
  Percent,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getAllIssues, listDepartments } from '@/lib/api';
import { buildAnalytics } from '@/lib/analytics';
import type { Department, Issue } from '@/lib/types';
import { cn, formatNumber, percent, safeErrorMessage } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, Skeleton, StatCard } from '@/components/ui/Primitives';

const STATUS_COLORS = ['#94A3B8', '#F59E0B', '#0EA5E9', '#8B5CF6', '#2563EB', '#10B981'];
const RANGES = [
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
] as const;

export function Analytics() {
  const { profile, isAdmin } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<(typeof RANGES)[number]['value']>('all');

  async function load() {
    setLoading(true);
    try {
      const [issueRows, departmentRows] = await Promise.all([getAllIssues(), listDepartments()]);
      setIssues(issueRows);
      setDepartments(departmentRows);
      setError(null);
    } catch (caught) {
      setError(safeErrorMessage(caught, 'Could not load analytics data.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const scopedIssues = useMemo(() => {
    const byDepartment = isAdmin
      ? issues
      : issues.filter((issue) => issue.assigned_department === profile?.department_id);
    if (range === 'all') return byDepartment;
    const cutoff = Date.now() - Number(range) * 24 * 60 * 60 * 1000;
    return byDepartment.filter((issue) => new Date(issue.created_at).getTime() >= cutoff);
  }, [issues, isAdmin, profile?.department_id, range]);

  const analytics = useMemo(() => buildAnalytics(scopedIssues, departments), [scopedIssues, departments]);
  const { stats } = analytics;

  const locationMax = Math.max(1, ...analytics.locations.map((item) => item.count));
  const openIssues = stats.total - stats.resolved;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-brand-600">City performance</span>
          <h1 className="mt-1.5 text-2xl font-extrabold text-heading sm:text-3xl">Analytics</h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            Every chart is calculated live from CivicPulse database records
            {isAdmin ? '' : ' assigned to your department'}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-card p-1">
            {RANGES.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setRange(option.value)}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition',
                  range === option.value ? 'bg-navy text-white' : 'text-ink-soft hover:bg-slate-100',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Link
            to="/admin"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 text-[13px] font-semibold text-white transition hover:bg-brand-700"
          >
            Manage queue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Reports in range" value={stats.total} icon={BarChart3} loading={loading} />
        <StatCard label="Open complaints" value={openIssues} icon={Clock3} tone="amber" loading={loading} />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="emerald" loading={loading} />
        <StatCard
          label="Resolution rate"
          value={`${percent(stats.resolved, stats.total)}%`}
          icon={Percent}
          tone="teal"
          loading={loading}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-heading">Monthly complaint trend</h2>
              <p className="text-[12px] text-ink-muted">Reports filed vs. reports resolved, last 6 months.</p>
            </div>
            <TrendingUp className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-5 h-[280px]">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.monthly} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="reportedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-bar)" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="var(--chart-bar)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="resolvedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-bar-alt)" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="var(--chart-bar-alt)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--chart-tooltip-border)', backgroundColor: 'var(--chart-tooltip-bg)', fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="reported"
                    name="Reported"
                    stroke="var(--chart-bar)"
                    strokeWidth={2.5}
                    fill="url(#reportedGradient)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="var(--chart-bar-alt)"
                    strokeWidth={2.5}
                    fill="url(#resolvedGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-bold text-heading">Resolved vs unresolved</h2>
          <p className="text-[12px] text-ink-muted">Workflow distribution across all six stages.</p>
          <div className="mt-2 h-[210px]">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.statuses.filter((status) => status.count > 0)}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {analytics.statuses
                      .filter((status) => status.count > 0)
                      .map((entry) => (
                        <Cell key={entry.key} fill={STATUS_COLORS[analytics.statuses.indexOf(entry)]} />
                      ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--chart-tooltip-border)', backgroundColor: 'var(--chart-tooltip-bg)', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <ul className="mt-2 space-y-1.5">
            {analytics.statuses.map((status, index) => (
              <li key={status.key} className="flex items-center gap-2 text-[12px]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[index] }} />
                <span className="text-ink-soft">{status.label}</span>
                <span className="ml-auto font-semibold text-heading">{status.count}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card className="p-5">
          <h2 className="text-base font-bold text-heading">Issues by category</h2>
          <p className="text-[12px] text-ink-muted">Where the city is receiving the most complaints.</p>
          <div className="mt-4 h-[320px]">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.categories}
                  layout="vertical"
                  margin={{ top: 0, right: 16, bottom: 0, left: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--chart-grid)" />
                  <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={90}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--chart-tooltip-border)', backgroundColor: 'var(--chart-tooltip-bg)', fontSize: 12 }} />
                  <Bar dataKey="count" name="Reports" fill="var(--chart-bar)" radius={[0, 6, 6, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-heading">
            <MapPin className="h-4 w-4 text-brand-600" /> Issues by location
          </h2>
          <p className="text-[12px] text-ink-muted">Top reported neighbourhoods and landmarks.</p>
          <div className="mt-4 space-y-3">
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)
            ) : analytics.locations.length === 0 ? (
              <p className="rounded-xl bg-surface p-4 text-[12.5px] text-ink-muted">No location data yet.</p>
            ) : (
              analytics.locations.map((location) => (
                <div key={location.location}>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="truncate pr-2 font-medium text-heading">{location.location}</span>
                    <span className="shrink-0 font-semibold text-ink-muted">{location.count}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400"
                      style={{ width: `${Math.round((location.count / locationMax) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-heading">
              <Building2 className="h-4 w-4 text-brand-600" /> Department performance
            </h2>
            <p className="text-[12px] text-ink-muted">Completion rate of assigned work orders.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            {formatNumber(analytics.departments.length)} departments
          </span>
        </div>
        {loading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : analytics.departments.length === 0 ? (
          <p className="p-6 text-sm text-ink-muted">No departments have been configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                  <th className="px-5 py-3">Department</th>
                  <th className="px-3 py-3">Assigned</th>
                  <th className="px-3 py-3">In progress</th>
                  <th className="px-3 py-3">Resolved</th>
                  <th className="px-5 py-3">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.departments.map((department) => (
                  <tr key={department.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 text-[13px] font-semibold text-heading">{department.name}</td>
                    <td className="px-3 py-3.5 text-[12.5px] text-ink-soft">{department.total}</td>
                    <td className="px-3 py-3.5 text-[12.5px] text-ink-soft">{department.inProgress}</td>
                    <td className="px-3 py-3.5 text-[12.5px] text-ink-soft">{department.resolved}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-teal-500"
                            style={{ width: `${department.rate}%` }}
                          />
                        </div>
                        <span className="text-[12px] font-semibold text-heading">{department.rate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
