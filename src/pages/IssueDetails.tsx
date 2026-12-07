import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Copy,
  Hash,
  Link2,
  MapPin,
  MessageSquare,
  ShieldCheck,
  ThumbsUp,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { getIssue, listDepartments, addComment, toggleVote } from '@/lib/api';
import { getCategory, STATUS_META } from '@/lib/constants';
import type { Department, IssueDetail } from '@/lib/types';
import { cn, formatDate, formatDateTime, safeErrorMessage, timeAgo } from '@/lib/utils';
import { Avatar, Card, DemoBadge, EmptyState, Skeleton, StatusBadge } from '@/components/ui/Primitives';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Form';
import { StatusHistoryList, StatusStepper } from '@/components/issues/StatusTimeline';
import { OfficerActions } from '@/components/issues/OfficerActions';

export function IssueDetails() {
  const { id } = useParams<{ id: string }>();
  const { user, isOfficer, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState<IssueDetail | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [voting, setVoting] = useState(false);
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const loadedId = useRef<string | undefined>(undefined);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const detail = await getIssue(id, user?.id ?? null);
      setData(detail);
      setError(null);
    } catch (caught) {
      setError(safeErrorMessage(caught, 'This report could not be loaded.'));
    } finally {
      loadedId.current = id;
      setLoading(false);
    }
  }, [id, user?.id]);

  useEffect(() => {
    // Only show the skeleton when opening a different report, not after refreshing it.
    if (loadedId.current !== id) setLoading(true);
    void load();
  }, [id, load]);

  useEffect(() => {
    if (!isOfficer) return;
    listDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, [isOfficer]);

  async function handleSupport() {
    if (!user) {
      navigate('/login', { state: { from: `/issues/${id}` } });
      return;
    }
    if (!data) return;
    setVoting(true);
    try {
      const voted = await toggleVote(data.issue.id, user.id, data.hasVoted);
      setData({
        ...data,
        hasVoted: voted,
        issue: { ...data.issue, supporters: data.issue.supporters + (voted ? 1 : -1) },
      });
      toast.success(voted ? 'Support recorded' : 'Support removed', voted ? 'Neighbours and officers can see the growing support.' : undefined);
    } catch (caught) {
      toast.error('Could not record your support', safeErrorMessage(caught));
    } finally {
      setVoting(false);
    }
  }

  async function handleComment(event: React.FormEvent) {
    event.preventDefault();
    if (!user || !data) return;
    if (comment.trim().length < 2) {
      toast.error('Comment is too short', 'Write at least 2 characters.');
      return;
    }
    setPosting(true);
    try {
      const created = await addComment(data.issue.id, user.id, comment);
      setData({ ...data, comments: [...data.comments, created] });
      setComment('');
      toast.success('Comment posted');
    } catch (caught) {
      toast.error('Could not post your comment', safeErrorMessage(caught));
    } finally {
      setPosting(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied', 'Share this report with your neighbours.');
    } catch {
      toast.error('Could not copy the link');
    }
  }

  if (loading) return <IssueDetailsSkeleton />;

  if (error || !data) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-card p-8 text-center shadow-card">
          <h1 className="text-xl font-bold text-heading">Report not available</h1>
          <p className="mt-2 text-sm text-ink-soft">{error ?? 'This report could not be found.'}</p>
          <Link to="/community" className={buttonStyles({ className: 'mt-5' })}>
            Back to community issues
          </Link>
        </div>
      </div>
    );
  }

  const { issue, comments, history, hasVoted } = data;
  const category = getCategory(issue.category);
  const CategoryIcon = category.icon;

  return (
    <div className="container-page py-8 sm:py-12">
      <Link
        to="/community"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted transition hover:text-heading"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All community issues
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={issue.status} />
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', category.tint)}>
          <CategoryIcon className="h-3.5 w-3.5" /> {category.label}
        </span>
        {issue.is_demo ? <DemoBadge /> : null}
        <span className="ml-auto font-mono text-[12px] font-semibold text-ink-muted">{issue.reference_number}</span>
      </div>

      <h1 className="mt-3 max-w-3xl text-2xl font-extrabold leading-tight text-heading sm:text-[34px]">
        {issue.title}
      </h1>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-slate-400" /> {issue.location}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-slate-400" /> Reported {formatDate(issue.created_at)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <UserRound className="h-4 w-4 text-slate-400" /> {issue.reporter_name}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MessageSquare className="h-4 w-4 text-slate-400" /> {comments.length}{' '}
          {comments.length === 1 ? 'comment' : 'comments'}
        </span>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            {issue.image_url ? (
              <img
                src={issue.image_url}
                alt={`Photograph attached to report ${issue.reference_number}`}
                className="max-h-[420px] w-full object-cover"
              />
            ) : (
              <div className={cn('flex h-52 flex-col items-center justify-center gap-2', category.tint)}>
                <CategoryIcon className="h-10 w-10 opacity-70" />
                <p className="text-[12px] font-semibold uppercase tracking-wide opacity-80">
                  No photograph was attached
                </p>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5">
              <span className="text-[12px] text-ink-muted">
                Reported {formatDateTime(issue.created_at)} · Last update {timeAgo(issue.updated_at)}
              </span>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand-700 hover:underline"
              >
                <Link2 className="h-3.5 w-3.5" /> Copy link
              </button>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-base font-bold text-heading">Issue description</h2>
            <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-soft">
              {issue.description}
            </p>

            <div className="mt-5 grid gap-3 rounded-xl bg-surface p-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">Location</p>
                <p className="mt-1 text-[13.5px] font-medium text-heading">{issue.location}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">Coordinates</p>
                {issue.latitude != null && issue.longitude != null ? (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${issue.latitude}&mlon=${issue.longitude}#map=18/${issue.latitude}/${issue.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand-700 hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {issue.latitude.toFixed(4)}, {issue.longitude.toFixed(4)}
                  </a>
                ) : (
                  <p className="mt-1 text-[13.5px] text-ink-muted">Not provided</p>
                )}
              </div>
            </div>
          </Card>

          {issue.resolution_image_url ? (
            <Card className="overflow-hidden border-emerald-200">
              <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50 px-5 py-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-emerald-800">Resolution evidence</h2>
                {issue.resolved_at ? (
                  <span className="ml-auto text-[11.5px] font-medium text-emerald-700">
                    Closed {formatDate(issue.resolved_at)}
                  </span>
                ) : null}
              </div>
              <img
                src={issue.resolution_image_url}
                alt="Photograph of the completed work"
                className="max-h-80 w-full object-cover"
              />
            </Card>
          ) : null}

          {isOfficer ? (
            <OfficerActions issue={issue} departments={departments} onUpdated={load} />
          ) : null}

          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-heading">Official updates</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {history.length} {history.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            <p className="mt-1 text-[12.5px] text-ink-muted">
              Every status change is recorded with a timestamp and the responsible officer.
            </p>
            <div className="mt-5">
              <StatusHistoryList entries={history} />
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-base font-bold text-heading">
              Discussion <span className="text-ink-muted">({comments.length})</span>
            </h2>

            {comments.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No comments yet"
                description="Add local context, confirm the problem or ask the department a question."
                className="py-8"
              />
            ) : (
              <ul className="mt-4 space-y-4">
                {comments.map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    <Avatar name={entry.author_name} size="sm" />
                    <div className="min-w-0 flex-1 rounded-xl bg-surface px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-bold text-heading">{entry.author_name}</span>
                        {entry.user_id === issue.reported_by ? (
                          <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
                            Reporter
                          </span>
                        ) : null}
                        <span className="text-[11.5px] text-ink-muted">{timeAgo(entry.created_at)}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
                        {entry.content}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {user ? (
              <form onSubmit={handleComment} className="mt-5 border-t border-slate-100 pt-5">
                <label htmlFor="comment" className="field-label">
                  Add a comment
                </label>
                <Textarea
                  id="comment"
                  rows={3}
                  maxLength={2000}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Share context or ask a question about this report…"
                  className="min-h-[96px]"
                />
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-[11.5px] text-ink-muted">{comment.length}/2000</span>
                  <Button type="submit" size="sm" loading={posting} disabled={comment.trim().length < 2}>
                    Post comment
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-4">
                <p className="text-[13px] text-ink-soft">Sign in to join the discussion on this report.</p>
                <Link to="/login" className={buttonStyles({ size: 'sm' })}>
                  Sign in to comment
                </Link>
              </div>
            )}
          </Card>
        </div>

        <aside className="space-y-5">
          <Card className="p-5">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-heading">{issue.supporters}</span>
              <span className="text-[13px] font-medium text-ink-muted">
                {issue.supporters === 1 ? 'supporter' : 'supporters'}
              </span>
            </div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
              Reports with more community support are prioritised during municipal review.
            </p>
            <Button
              type="button"
              onClick={handleSupport}
              loading={voting}
              variant={hasVoted ? 'secondary' : 'primary'}
              className="mt-4 w-full"
            >
              <ThumbsUp className={cn('h-4 w-4', hasVoted && 'fill-current')} />
              {hasVoted ? 'You support this report' : 'Support this report'}
            </Button>
            {!user ? (
              <p className="mt-2 text-center text-[11.5px] text-ink-muted">Sign in required to support</p>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-bold text-heading">Progress</h2>
            <p className="mt-1 text-[12px] text-ink-muted">{STATUS_META[issue.status].description}</p>
            <div className="mt-4">
              <StatusStepper status={issue.status} />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-bold text-heading">Report details</h2>
            <dl className="mt-3 space-y-3 text-[13px]">
              <DetailRow icon={Hash} label="Reference" value={issue.reference_number} mono />
              <DetailRow icon={CategoryIcon} label="Category" value={category.label} />
              <DetailRow icon={CalendarDays} label="Reported on" value={formatDate(issue.created_at)} />
              <DetailRow
                icon={Building2}
                label="Department"
                value={issue.department?.name ?? 'Awaiting assignment'}
              />
              <DetailRow
                icon={ShieldCheck}
                label="Reported by"
                value={`${issue.reporter_name} (identity protected)`}
              />
            </dl>
            {issue.is_demo ? (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] leading-relaxed text-amber-800">
                This is seeded demonstration data for the project showcase, not a real municipal
                complaint.
              </p>
            ) : null}
          </Card>

          {isAdmin ? (
            <div className="rounded-2xl border border-slate-200 bg-card p-5">
              <p className="flex items-center gap-2 text-[12px] font-semibold text-heading">
                <Copy className="h-3.5 w-3.5" /> Administrator tools
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">
                Status, department and evidence controls are in the officer panel above. Citizens can
                never change official report fields.
              </p>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: typeof Hash;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{label}</dt>
        <dd className={cn('mt-0.5 break-words font-medium text-heading', mono && 'font-mono text-[12.5px]')}>
          {value}
        </dd>
      </div>
    </div>
  );
}

function IssueDetailsSkeleton() {
  return (
    <div className="container-page py-10">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-5 h-9 w-3/4 max-w-2xl" />
      <Skeleton className="mt-3 h-4 w-64" />
      <div className="mt-7 grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
        <div className="space-y-5">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
