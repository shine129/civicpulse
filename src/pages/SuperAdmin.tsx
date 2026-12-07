import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Crown,
  FileText,
  Fingerprint,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { getSuperAdminOverview } from '@/lib/api';
import { ROLE_LABEL } from '@/lib/constants';
import type { Role, SuperAdminOverview } from '@/lib/types';
import { cn, formatDate, formatNumber, safeErrorMessage } from '@/lib/utils';
import { AccessDenied } from '@/components/layout/RequireAuth';
import { Button } from '@/components/ui/Button';
import { Card, Skeleton } from '@/components/ui/Primitives';

const ROLE_BADGE: Record<Role, string> = {
  citizen: 'bg-slate-100 text-ink-soft ring-slate-200',
  staff: 'bg-amber-50 text-amber-700 ring-amber-200',
  admin: 'bg-sky-50 text-sky-700 ring-sky-200',
  super_admin: 'bg-violet-50 text-violet-700 ring-violet-200',
};

function RoleChip({ role }: { role: Role }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ring-1 ring-inset',
        ROLE_BADGE[role] ?? ROLE_BADGE.citizen,
      )}
    >
      {role === 'super_admin' ? <Crown className="h-3 w-3" /> : null}
      {ROLE_LABEL[role] ?? role}
    </span>
  );
}

export function SuperAdmin() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<SuperAdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setDenied(false);
    try {
      setData(await getSuperAdminOverview());
    } catch (caught) {
      // The database re-checks the role, so a refused read is a real denial.
      const code = (caught as { code?: string } | null)?.code;
      const message = safeErrorMessage(caught, '');
      if (code === '42501' || /super admin access required/i.test(message)) {
        setDenied(true);
      } else {
        setError(message || 'The database did not respond.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function copyId(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error('Could not copy', 'Select the value and copy it manually.');
    }
  }

  if (denied) return <AccessDenied />;

  const totals = data?.totals;
  const tiles = [
    { label: 'Accounts', value: totals?.profiles ?? 0, icon: Users, tone: 'text-brand-600 bg-brand-50' },
    { label: 'Citizens', value: totals?.citizens ?? 0, icon: Users, tone: 'text-sky-700 bg-sky-50' },
    { label: 'Staff', value: totals?.staff ?? 0, icon: ShieldCheck, tone: 'text-amber-700 bg-amber-50' },
    { label: 'Admins', value: totals?.admins ?? 0, icon: ShieldCheck, tone: 'text-violet-700 bg-violet-50' },
    { label: 'Reports', value: totals?.issues ?? 0, icon: FileText, tone: 'text-ink-soft bg-slate-100' },
    { label: 'Resolved', value: totals?.resolved ?? 0, icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-4xl bg-navy-sheen p-5 text-white shadow-card sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40" aria-hidden />
        <div
          className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-violet-500/25 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-violet-200 backdrop-blur">
              <Crown className="h-3 w-3" /> Super Admin · exclusive
            </span>
            <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-tight text-white sm:text-[34px]">
              Platform control
            </h1>
            <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-white/80">
              This area is unlocked for one account only. Every read is re-authorised inside the
              database, so the URL alone opens nothing for anybody else.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void load()}
            loading={loading}
            className="rounded-xl border border-white/15 text-white/90 hover:bg-white/10 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </div>
      </section>

      {error ? (
        <Card className="border-red-200 bg-red-50 p-5">
          <p className="text-sm font-bold text-red-800">The database did not return an overview</p>
          <p className="mt-1 text-[13px] leading-relaxed text-red-700">{error}</p>
          <p className="mt-2 text-[12px] leading-relaxed text-red-700">
            If the tables are missing, run <code className="rounded bg-white px-1">supabase/migrations/2026-12-05-super-admin.sql</code>{' '}
            in the SQL editor first.
          </p>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl border border-slate-200/80 bg-card p-4 shadow-card">
            <span className={cn('grid h-8 w-8 place-items-center rounded-lg', tile.tone)}>
              <tile.icon className="h-4 w-4" />
            </span>
            {loading ? (
              <Skeleton className="mt-3 h-7 w-16" />
            ) : (
              <p className="mt-2.5 text-2xl font-extrabold text-heading">{formatNumber(tile.value)}</p>
            )}
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">{tile.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-heading">
            <Crown className="h-4 w-4 text-violet-600" /> Your exclusive access
          </h2>
          {loading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : (
            <>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                The role is tied to your Supabase Auth UUID and to the single row in{' '}
                <code className="rounded bg-slate-100 px-1 text-[12px]">platform_owner</code>. Assigning it
                to a second account is refused by the database.
              </p>
              <dl className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-[13px]">
                <div className="flex items-center gap-2.5">
                  <Fingerprint className="h-4 w-4 text-slate-400" />
                  <dt className="text-ink-muted">Account UUID</dt>
                  <dd className="ml-auto">
                    <button
                      type="button"
                      onClick={() => void copyId(user?.id ?? '', 'Account UUID')}
                      className="inline-flex max-w-[11rem] items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 font-mono text-[11px] font-semibold text-ink-soft transition hover:bg-slate-100 hover:text-heading"
                    >
                      <span className="truncate">{user?.id}</span>
                      <Copy className="h-3 w-3 shrink-0" />
                    </button>
                  </dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-slate-400" />
                  <dt className="text-ink-muted">Role</dt>
                  <dd className="ml-auto">{profile ? <RoleChip role={profile.role} /> : '—'}</dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <Activity className="h-4 w-4 text-slate-400" />
                  <dt className="text-ink-muted">Granted</dt>
                  <dd className="ml-auto font-medium text-heading">
                    {data?.owner ? formatDate(data.owner.assigned_at) : '—'}
                  </dd>
                </div>
              </dl>
              {data?.owner?.note ? (
                <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11.5px] leading-relaxed text-ink-muted">
                  Grant note: {data.owner.note}
                </p>
              ) : null}
            </>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-heading">Registered accounts</h2>
            <p className="mt-0.5 text-[11.5px] text-ink-muted">
              Visible to the super admin only, by database policy. Newest 50.
            </p>
          </div>
          {loading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-9 w-full" />
              ))}
            </div>
          ) : (data?.users.length ?? 0) === 0 ? (
            <p className="p-5 text-[13px] text-ink-muted">No accounts yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data?.users.map((account) => (
                <li key={account.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-heading">{account.full_name}</p>
                    <p className="truncate text-[11.5px] text-ink-muted">{account.email}</p>
                  </div>
                  <RoleChip role={account.role} />
                  <span className="hidden shrink-0 text-[11px] text-ink-muted sm:block">
                    {formatDate(account.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-heading">Role audit trail</h2>
          <p className="mt-0.5 text-[11.5px] text-ink-muted">
            Written by a database trigger on every role change. The browser cannot write here.
          </p>
        </div>
        {loading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        ) : (data?.role_changes.length ?? 0) === 0 ? (
          <p className="p-5 text-[13px] text-ink-muted">No role changes recorded yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data?.role_changes.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center gap-x-2 gap-y-1 px-5 py-3 text-[12.5px]"
              >
                <span className="font-semibold text-heading">
                  {entry.old_role ?? 'none'} → {entry.new_role}
                </span>
                <span className="text-ink-muted">
                  by {entry.actor_role ?? 'unknown'} {entry.actor_id ? `(${entry.actor_id.slice(0, 8)}…)` : ''}
                </span>
                <span className="ml-auto text-[11px] text-ink-muted">{formatDate(entry.changed_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
