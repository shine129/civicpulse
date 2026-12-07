import { Check, CircleDot } from 'lucide-react';
import { STATUS_FLOW, STATUS_META } from '@/lib/constants';
import type { IssueStatus, StatusHistoryEntry } from '@/lib/types';
import { cn, formatDateTime } from '@/lib/utils';

export function StatusStepper({ status }: { status: IssueStatus }) {
  const currentIndex = STATUS_FLOW.indexOf(status);
  const progress =
    currentIndex <= 0 ? 0 : Math.round((currentIndex / (STATUS_FLOW.length - 1)) * 100);

  return (
    <div>
      <div className="relative mb-5 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-500 via-teal-400 to-brand-300 transition-[width] duration-700 ease-out-expo"
          style={{ width: `${progress}%` }}
        />
      </div>
      <ol className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {STATUS_FLOW.map((step, index) => {
        const complete = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li key={step} className="flex items-start gap-2.5">
            <span
              className={cn(
                'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[10px] font-extrabold transition-all duration-300',
                complete && 'border-teal-500 bg-gradient-to-br from-teal-400 to-teal-600 text-white',
                active && 'border-brand-600 bg-brand-sheen text-white ring-4 ring-brand-100',
                !complete && !active && 'border-slate-200 bg-card text-slate-400',
              )}
              aria-current={active ? 'step' : undefined}
            >
              {complete ? <Check className="h-3.5 w-3.5" /> : index + 1}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  'text-[12.5px] font-bold leading-tight',
                  active ? 'text-brand-700' : complete ? 'text-heading' : 'text-slate-500',
                )}
              >
                {STATUS_META[step].label}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
    </div>
  );
}

export function StatusHistoryList({ entries }: { entries: StatusHistoryEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="rounded-2xl bg-slate-50 p-4 text-[13px] leading-relaxed text-ink-muted">
        No official updates have been posted yet. You will receive a notification as soon as an
        officer reviews this report.
      </p>
    );
  }

  return (
    <ol className="relative space-y-5 border-l border-slate-200 pl-6">
      {entries.map((entry, index) => {
        const meta = STATUS_META[entry.new_status] ?? STATUS_META.reported;
        const latest = index === entries.length - 1;
        return (
          <li key={entry.id} className="relative">
            <span
              className={cn(
                'absolute -left-[31px] top-1 grid h-5 w-5 place-items-center rounded-full ring-4 ring-card transition-colors',
                latest ? 'bg-brand-sheen shadow-glow-sm' : 'bg-slate-300',
              )}
            >
              {latest ? (
                <CircleDot className="h-3 w-3 text-white" />
              ) : (
                <Check className="h-3 w-3 text-white" />
              )}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset',
                  meta.badge,
                )}
              >
                {meta.label}
              </span>
              <span className="text-[12px] text-ink-muted">{formatDateTime(entry.created_at)}</span>
            </div>
            {entry.remarks ? (
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">{entry.remarks}</p>
            ) : (
              <p className="mt-1.5 text-[13.5px] text-ink-muted">
                Status changed to {meta.label.toLowerCase()}.
              </p>
            )}
            <p className="mt-1 text-[12px] text-slate-500">
              Updated by {entry.updated_by_name ?? 'Municipal officer'}
              {entry.previous_status
                ? ` · ${STATUS_META[entry.previous_status]?.label ?? entry.previous_status} → ${meta.label}`
                : ''}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
