import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORIES, SORT_OPTIONS, STATUS_FLOW, STATUS_META } from '@/lib/constants';
import { listIssues } from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { IssueWithMeta } from '@/lib/types';
import { cn, formatNumber, safeErrorMessage } from '@/lib/utils';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Form';
import { EmptyState, IssueCardSkeleton, Spinner } from '@/components/ui/Primitives';
import { IssueCard } from '@/components/issues/IssueCard';
import { SetupNotice } from '@/components/SetupNotice';

const PAGE_SIZE = 9;

export function CommunityIssues() {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const category = params.get('category') ?? 'all';
  const status = params.get('status') ?? 'all';
  const sort = params.get('sort') ?? 'newest';

  const [searchInput, setSearchInput] = useState(search);
  const [issues, setIssues] = useState<IssueWithMeta[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          Object.entries(patch).forEach(([key, value]) => {
            if (!value || value === 'all') next.delete(key);
            else next.set(key, value);
          });
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput.trim() === search) return;
      updateParams({ q: searchInput.trim() || null });
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    setLoading(true);
    setError(null);
    listIssues({ search, category, status, sort, page: 0, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!active) return;
        setIssues(result.issues);
        setTotal(result.total);
        setHasMore(result.hasMore);
        setPage(0);
      })
      .catch((caught) => {
        if (!active) return;
        setError(safeErrorMessage(caught, 'Could not load community reports.'));
        setIssues([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, status, sort]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const result = await listIssues({ search, category, status, sort, page: nextPage, pageSize: PAGE_SIZE });
      setIssues((current) => [...current, ...result.issues]);
      setPage(nextPage);
      setHasMore(result.hasMore);
    } catch (caught) {
      setError(safeErrorMessage(caught, 'Could not load more reports.'));
    } finally {
      setLoadingMore(false);
    }
  }

  const activeFilterCount = [search, category !== 'all' ? category : '', status !== 'all' ? status : ''].filter(
    Boolean,
  ).length;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Community feed</span>
          <h1 className="mt-2 text-3xl font-extrabold text-heading sm:text-4xl">Community Issues</h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
            Explore what residents have reported across the city. Search by keyword, filter by category
            or status, and add your support to reports that affect your neighbourhood.
          </p>
        </div>
        <Link to="/report" className={buttonStyles()}>
          <Plus className="h-4 w-4" /> Report an Issue
        </Link>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200/80 bg-card p-3.5 shadow-card">
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title, description, location or reference…"
              className="pl-10"
              aria-label="Search reports"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateParams({ q: null });
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <Select
            value={category}
            onChange={(event) => updateParams({ category: event.target.value })}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <Select
            value={status}
            onChange={(event) => updateParams({ status: event.target.value })}
            aria-label="Filter by status"
          >
            <option value="all">Any status</option>
            {STATUS_FLOW.map((option) => (
              <option key={option} value={option}>
                {STATUS_META[option].label}
              </option>
            ))}
          </Select>

          <Select
            value={sort}
            onChange={(event) => updateParams({ sort: event.target.value === 'newest' ? null : event.target.value })}
            aria-label="Sort reports"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        {activeFilterCount > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-muted">
              <Filter className="h-3.5 w-3.5" /> Active filters:
            </span>
            {search ? <FilterChip label={`“${search}”`} onClear={() => { setSearchInput(''); updateParams({ q: null }); }} /> : null}
            {category !== 'all' ? (
              <FilterChip
                label={CATEGORIES.find((item) => item.value === category)?.label ?? category}
                onClear={() => updateParams({ category: null })}
              />
            ) : null}
            {status !== 'all' ? (
              <FilterChip
                label={STATUS_META[status as keyof typeof STATUS_META]?.label ?? status}
                onClear={() => updateParams({ status: null })}
              />
            ) : null}
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setParams(new URLSearchParams(), { replace: true });
              }}
              className="ml-auto text-[12px] font-semibold text-brand-700 hover:underline"
            >
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {!isSupabaseConfigured ? (
        <div className="mt-8">
          <SetupNotice title="Community reports need the database" />
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p className="font-semibold">We could not load the community feed.</p>
          <p className="mt-1">{error}</p>
        </div>
      ) : loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <IssueCardSkeleton key={index} />
          ))}
        </div>
      ) : issues.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-card">
          <EmptyState
            icon={SlidersHorizontal}
            title="No reports match these filters"
            description="Try a different category, clear the search, or be the first to report this kind of problem."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchInput('');
                    setParams(new URLSearchParams(), { replace: true });
                  }}
                >
                  Reset filters
                </Button>
                <Link to="/report" className={buttonStyles({ size: 'sm' })}>
                  Report an Issue
                </Link>
              </div>
            }
          />
        </div>
      ) : (
        <>
          <p className="mt-6 text-[13px] font-medium text-ink-muted">
            Showing {formatNumber(issues.length)} of {formatNumber(total)}{' '}
            {total === 1 ? 'report' : 'reports'}
          </p>
          <div
            key={`${search}|${category}|${status}|${sort}`}
            className="mt-4 grid animate-fade-up gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>

          {hasMore ? (
            <div className="mt-8 flex justify-center">
              <Button variant="outline" onClick={loadMore} loading={loadingMore}>
                {loadingMore ? 'Loading…' : 'Load more reports'}
              </Button>
            </div>
          ) : (
            <p className="mt-8 text-center text-[12.5px] text-ink-muted">
              You have reached the end of the community feed.
            </p>
          )}
        </>
      )}

      {isSupabaseConfigured && !loading && issues.some((issue) => issue.is_demo) ? (
        <p className={cn('mt-8 rounded-xl bg-slate-50 p-4 text-center text-[12.5px] text-ink-muted')}>
          Reports marked <span className="font-semibold text-heading">Demo data</span> were seeded to
          demonstrate the interface. They are not real municipal complaints.
        </p>
      ) : null}
    </div>
  );
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[12px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-100">
      {label}
      <button type="button" onClick={onClear} aria-label={`Remove filter ${label}`} className="rounded-full p-0.5 hover:bg-brand-100">
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
