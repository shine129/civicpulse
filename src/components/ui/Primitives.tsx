import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { STATUS_META } from '@/lib/constants';
import { Counter } from '@/components/effects/Counter';
import { formatNumber } from '@/lib/utils';
import type { IssueStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('card-surface', className)}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  className?: string;
}) {
  return (
    <div className={cn(align === 'center' && 'mx-auto max-w-2xl text-center', className)}>
      {eyebrow ? (
        <span className="inline-flex items-center gap-2 rounded-full border border-brand-200/70 bg-brand-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden />
          {eyebrow}
        </span>
      ) : null}
      <h2 className="mt-3 text-balance text-2xl font-extrabold leading-[1.15] text-heading sm:text-[34px]">
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            'mt-3 text-[15px] leading-relaxed text-ink-soft',
            align === 'center' && 'mx-auto max-w-xl',
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function StatusBadge({
  status,
  className,
  size = 'md',
}: {
  status: IssueStatus;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const meta = STATUS_META[status] ?? STATUS_META.reported;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-bold ring-1 ring-inset backdrop-blur-sm',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        meta.badge,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-white/40 bg-white/80 px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-navy-800 shadow-soft backdrop-blur',
        className,
      )}
      title="This is demonstration data seeded for the project demo, not a real citizen submission."
    >
      Demo data
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  loading = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: 'brand' | 'amber' | 'teal' | 'violet' | 'emerald' | 'slate';
  loading?: boolean;
}) {
  const tones: Record<string, { chip: string; glow: string }> = {
    brand: { chip: 'bg-brand-50 text-brand-700 ring-brand-100', glow: 'from-brand-400/15' },
    amber: { chip: 'bg-amber-50 text-amber-700 ring-amber-100', glow: 'from-amber-400/15' },
    teal: { chip: 'bg-teal-50 text-teal-700 ring-teal-100', glow: 'from-teal-400/15' },
    violet: { chip: 'bg-violet-50 text-violet-700 ring-violet-100', glow: 'from-violet-400/15' },
    emerald: { chip: 'bg-emerald-50 text-emerald-700 ring-emerald-100', glow: 'from-emerald-400/15' },
    slate: { chip: 'bg-slate-100 text-slate-600 ring-slate-200', glow: 'from-slate-400/10' },
  };
  const palette = tones[tone] ?? tones.brand;

  return (
    <div className="group relative overflow-hidden rounded-3xl border border-slate-200/70 bg-card p-5 shadow-card transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-slate-300/70 hover:shadow-card-hover">
      <span
        className={cn(
          'pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br to-transparent opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100',
          palette.glow,
        )}
        aria-hidden
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-muted">
          {label}
        </p>
        <span
          className={cn(
            'grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3',
            palette.chip,
          )}
        >
          <Icon className="h-[17px] w-[17px]" strokeWidth={2.2} aria-hidden />
        </span>
      </div>
      {loading ? (
        <div className="relative mt-3 h-8 w-16 animate-pulse rounded-lg bg-slate-100" />
      ) : typeof value === 'number' ? (
        <Counter
          value={value}
          format={(next) => formatNumber(Math.round(next))}
          className="relative mt-1.5 block text-[30px] font-extrabold leading-none tracking-tight text-heading"
        />
      ) : (
        <p className="relative mt-1.5 text-[30px] font-extrabold leading-none tracking-tight text-heading">
          {value}
        </p>
      )}
      {hint ? <p className="relative mt-1.5 text-[11.5px] text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center px-6 py-14 text-center',
        className,
      )}
    >
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-50 to-teal-50 text-brand-600 ring-1 ring-inset ring-brand-100">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <h3 className="mt-4 text-base font-bold text-heading">{title}</h3>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-ink-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        'inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600',
        className,
      )}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-slate-200/70', className)} />;
}

export function IssueCardSkeleton() {
  return (
    <div className="card-surface overflow-hidden">
      <Skeleton className="h-40 w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="flex justify-between pt-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16" />
        </div>
      </div>
    </div>
  );
}

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string | null | undefined;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-10 w-10 text-xs',
    lg: 'h-14 w-14 text-base',
  };
  const label = (name ?? 'CP')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-navy-800 to-navy-950 font-bold text-white ring-2 ring-white/15',
        sizes[size],
        className,
      )}
      aria-hidden
    >
      {label || 'CP'}
    </span>
  );
}
