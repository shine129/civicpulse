import { CATEGORIES, STATUS_FLOW, STATUS_META } from './constants';
import type { AdminStats, Department, Issue, IssueStatus } from './types';
import { percent } from './utils';

export interface CategoryDatum {
  key: string;
  label: string;
  count: number;
}

export interface StatusDatum {
  key: IssueStatus;
  label: string;
  count: number;
}

export interface MonthlyDatum {
  month: string;
  reported: number;
  resolved: number;
}

export interface LocationDatum {
  location: string;
  count: number;
}

export interface DepartmentDatum {
  id: string;
  name: string;
  total: number;
  resolved: number;
  inProgress: number;
  rate: number;
}

export interface AnalyticsData {
  stats: AdminStats;
  categories: CategoryDatum[];
  statuses: StatusDatum[];
  monthly: MonthlyDatum[];
  locations: LocationDatum[];
  departments: DepartmentDatum[];
}

const MONTH_LABEL = new Intl.DateTimeFormat('en-IN', { month: 'short', year: '2-digit' });

function monthKey(value: string | Date) {
  const date = typeof value === 'string' ? new Date(value) : value;
  return `${date.getFullYear()}-${date.getMonth()}`;
}

export function buildStats(issues: Issue[]): AdminStats {
  const total = issues.length;
  const counts = STATUS_FLOW.reduce<Record<string, number>>((accumulator, status) => {
    accumulator[status] = 0;
    return accumulator;
  }, {});
  for (const issue of issues) counts[issue.status] = (counts[issue.status] ?? 0) + 1;

  const resolved = counts.resolved ?? 0;
  return {
    total,
    pending: (counts.reported ?? 0) + (counts.under_review ?? 0),
    verified: (counts.verified ?? 0) + (counts.assigned ?? 0),
    inProgress: counts.in_progress ?? 0,
    resolved,
    resolutionRate: percent(resolved, total),
  };
}

export function buildAnalytics(issues: Issue[], departments: Department[]): AnalyticsData {
  const stats = buildStats(issues);

  const categories: CategoryDatum[] = CATEGORIES.map((category) => ({
    key: category.value,
    label: category.short,
    count: issues.filter((issue) => issue.category === category.value).length,
  })).sort((a, b) => b.count - a.count);

  const statuses: StatusDatum[] = STATUS_FLOW.map((status) => ({
    key: status,
    label: STATUS_META[status].label,
    count: issues.filter((issue) => issue.status === status).length,
  }));

  const now = new Date();
  const monthly: MonthlyDatum[] = [];
  for (let index = 5; index >= 0; index -= 1) {
    const cursor = new Date(now.getFullYear(), now.getMonth() - index, 1);
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}`;
    monthly.push({
      month: MONTH_LABEL.format(cursor),
      reported: issues.filter((issue) => monthKey(issue.created_at) === key).length,
      resolved: issues.filter((issue) => issue.resolved_at && monthKey(issue.resolved_at) === key).length,
    });
  }

  const locationCounts = new Map<string, number>();
  for (const issue of issues) {
    const label = issue.location.split(',')[0]?.trim() || 'Unknown';
    locationCounts.set(label, (locationCounts.get(label) ?? 0) + 1);
  }
  const locations: LocationDatum[] = Array.from(locationCounts.entries())
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  const departmentStats: DepartmentDatum[] = departments
    .map((department) => {
      const owned = issues.filter((issue) => issue.assigned_department === department.id);
      const resolved = owned.filter((issue) => issue.status === 'resolved').length;
      return {
        id: department.id,
        name: department.name,
        total: owned.length,
        resolved,
        inProgress: owned.filter((issue) => issue.status === 'in_progress').length,
        rate: percent(resolved, owned.length),
      };
    })
    .sort((a, b) => b.total - a.total);

  const unassigned = issues.filter((issue) => !issue.assigned_department);
  if (unassigned.length > 0) {
    departmentStats.push({
      id: 'unassigned',
      name: 'Unassigned',
      total: unassigned.length,
      resolved: unassigned.filter((issue) => issue.status === 'resolved').length,
      inProgress: unassigned.filter((issue) => issue.status === 'in_progress').length,
      rate: percent(unassigned.filter((issue) => issue.status === 'resolved').length, unassigned.length),
    });
  }

  return { stats, categories, statuses, monthly, locations, departments: departmentStats };
}

export function buildCategoryLookup(issues: Issue[]): Map<string, number> {
  const lookup = new Map<string, number>();
  for (const issue of issues) lookup.set(issue.category, (lookup.get(issue.category) ?? 0) + 1);
  return lookup;
}
