import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, MapPin, ThumbsUp } from 'lucide-react';
import type { IssueWithMeta } from '@/lib/types';
import { getCategory } from '@/lib/constants';
import { cn, formatDate } from '@/lib/utils';
import { DemoBadge, StatusBadge } from '@/components/ui/Primitives';

export function IssueCard({ issue }: { issue: IssueWithMeta }) {
  const category = getCategory(issue.category);
  const Icon = category.icon;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-card shadow-card transition-all duration-300 ease-out-expo hover:-translate-y-1.5 hover:border-brand-200/80 hover:shadow-card-hover">
      <Link to={`/issues/${issue.id}`} className="relative block h-44 overflow-hidden bg-slate-100">
        {issue.image_url ? (
          <img
            src={issue.image_url}
            alt={`Photo attached to report: ${issue.title}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.06]"
          />
        ) : (
          <div
            className={cn(
              'flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-50 to-slate-100 transition-transform duration-700 ease-out-expo group-hover:scale-[1.02]',
              category.tint,
            )}
          >
            <Icon className="h-9 w-9 opacity-80" strokeWidth={1.6} />
            <span className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] opacity-80">
              No photo attached
            </span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-navy-950/35 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusBadge status={issue.status} />
          {issue.is_demo ? <DemoBadge /> : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-muted">
          <span className={cn('rounded-md px-1.5 py-0.5', category.tint)}>{category.short}</span>
          <span className="text-slate-300">•</span>
          <span className="normal-case tracking-normal text-slate-500">{issue.reference_number}</span>
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-[15px] font-extrabold leading-snug text-heading transition-colors group-hover:text-brand-700">
          <Link to={`/issues/${issue.id}`}>{issue.title}</Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-muted">
          {issue.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            <span className="max-w-[160px] truncate">{issue.location}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5 text-slate-400" /> {formatDate(issue.created_at)}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[12.5px] font-bold text-teal-700">
            <ThumbsUp className="h-3.5 w-3.5" />
            {issue.supporters} {issue.supporters === 1 ? 'supporter' : 'supporters'}
          </span>
          <Link
            to={`/issues/${issue.id}`}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[12.5px] font-extrabold text-brand-700 transition-all duration-200 hover:bg-brand-50 hover:gap-1.5"
          >
            View details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
