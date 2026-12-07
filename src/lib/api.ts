import { getSupabase } from './supabase';
import type {
  Comment,
  CitizenStats,
  Department,
  Issue,
  IssueCategory,
  IssueDetail,
  IssueInput,
  IssueStatus,
  IssueWithMeta,
  Notification,
  Profile,
  StatusHistoryEntry,
  SuperAdminOverview,
} from './types';
import { cleanSearchTerm } from './utils';

export const ISSUE_IMAGE_BUCKET = 'issue-images';
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');

export function validateImageFile(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Please choose a JPG, PNG or WebP image.';
  if (file.size > IMAGE_MAX_BYTES) return 'Images must be 5 MB or smaller.';
  return null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

function mapIssue(row: Row): IssueWithMeta {
  const voteRows = Array.isArray(row.votes) ? row.votes : [];
  const supporters = voteRows.length > 0 ? Number(voteRows[0]?.count ?? 0) : 0;
  const { votes: _votes, ...rest } = row;
  return { ...(rest as unknown as Issue), supporters };
}

export interface ListIssuesOptions {
  search?: string;
  category?: string;
  status?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
  reporterId?: string;
  departmentId?: string;
}

export interface IssueListResult {
  issues: IssueWithMeta[];
  total: number;
  hasMore: boolean;
  page: number;
}

export async function listIssues(options: ListIssuesOptions = {}): Promise<IssueListResult> {
  const supabase = getSupabase();
  const page = Math.max(0, options.page ?? 0);
  const pageSize = options.pageSize ?? 9;
  const from = page * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from('issues').select('*, votes(count)', { count: 'exact' });

  const term = cleanSearchTerm(options.search ?? '');
  if (term) {
    query = query.or(
      [
        `title.ilike.%${term}%`,
        `description.ilike.%${term}%`,
        `location.ilike.%${term}%`,
        `reference_number.ilike.%${term}%`,
      ].join(','),
    );
  }
  if (options.category && options.category !== 'all') query = query.eq('category', options.category);
  if (options.status && options.status !== 'all') query = query.eq('status', options.status);
  if (options.reporterId) query = query.eq('reported_by', options.reporterId);
  if (options.departmentId) query = query.eq('assigned_department', options.departmentId);

  switch (options.sort) {
    case 'oldest':
      query = query.order('created_at', { ascending: true });
      break;
    case 'updated':
      query = query.order('updated_at', { ascending: false });
      break;
    default:
      query = query.order('created_at', { ascending: false });
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw error;

  const issues = (data ?? []).map(mapIssue);
  const total = count ?? issues.length;
  return { issues, total, hasMore: from + issues.length < total, page };
}

export async function getIssue(issueId: string, userId?: string | null): Promise<IssueDetail> {
  const supabase = getSupabase();
  const { data: issueRow, error } = await supabase
    .from('issues')
    .select('*, votes(count)')
    .eq('id', issueId)
    .maybeSingle();

  if (error) throw error;
  if (!issueRow) throw new Error('This report could not be found. It may have been removed.');

  const emptyResult: Promise<{ data: any; error: any }> = Promise.resolve({ data: null, error: null });

  const [commentsResult, historyResult, voteResult, departmentResult] = await Promise.all([
    supabase.from('comments').select('*').eq('issue_id', issueId).order('created_at', { ascending: true }),
    supabase
      .from('status_history')
      .select('*')
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true }),
    userId
      ? supabase.from('votes').select('id').eq('issue_id', issueId).eq('user_id', userId).maybeSingle()
      : emptyResult,
    issueRow.assigned_department
      ? supabase.from('departments').select('*').eq('id', issueRow.assigned_department).maybeSingle()
      : emptyResult,
  ]);

  if (commentsResult.error) throw commentsResult.error;
  if (historyResult.error) throw historyResult.error;

  const issue = mapIssue(issueRow);
  issue.department = (departmentResult.data as Department | null) ?? null;

  return {
    issue,
    comments: (commentsResult.data ?? []) as Comment[],
    history: (historyResult.data ?? []) as StatusHistoryEntry[],
    hasVoted: Boolean(voteResult.data),
  };
}

export async function createIssue(input: IssueInput, userId: string): Promise<IssueWithMeta> {
  const { data, error } = await getSupabase()
    .from('issues')
    .insert({
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category satisfies IssueCategory,
      location: input.location.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      image_url: input.image_url,
      reported_by: userId,
    })
    .select('*, votes(count)')
    .single();

  if (error) throw error;
  return mapIssue(data);
}

export async function uploadIssueImage(file: File, userId: string): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const supabase = getSupabase();
  const extension = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension || 'jpg'}`;

  const { error } = await supabase.storage.from(ISSUE_IMAGE_BUCKET).upload(path, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(ISSUE_IMAGE_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error('The image uploaded but no public URL was returned.');
  return data.publicUrl;
}

export async function toggleVote(
  issueId: string,
  userId: string,
  currentlyVoted: boolean,
): Promise<boolean> {
  const supabase = getSupabase();
  if (currentlyVoted) {
    const { error } = await supabase.from('votes').delete().eq('issue_id', issueId).eq('user_id', userId);
    if (error) throw error;
    return false;
  }

  const { error } = await supabase.from('votes').insert({ issue_id: issueId, user_id: userId });
  if (error) {
    // 23505 = duplicate key: the citizen already supports this report.
    if (error.code === '23505') return true;
    throw error;
  }
  return true;
}

export async function addComment(issueId: string, userId: string, content: string): Promise<Comment> {
  const { data, error } = await getSupabase()
    .from('comments')
    .insert({ issue_id: issueId, user_id: userId, content: content.trim() })
    .select('*')
    .single();
  if (error) throw error;
  return data as Comment;
}

export async function listNotifications(userId: string, limit = 30): Promise<Notification[]> {
  const { data, error } = await getSupabase()
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Notification[];
}

export async function countUnreadNotifications(userId: string): Promise<number> {
  const { count, error } = await getSupabase()
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
  return count ?? 0;
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const { error } = await getSupabase()
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await getSupabase()
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

async function countIssues(userId: string, statuses?: IssueStatus[]): Promise<number> {
  let query = getSupabase()
    .from('issues')
    .select('id', { count: 'exact', head: true })
    .eq('reported_by', userId);
  if (statuses && statuses.length > 0) query = query.in('status', statuses);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

export async function getCitizenStats(userId: string): Promise<CitizenStats> {
  const [total, pending, inProgress, resolved] = await Promise.all([
    countIssues(userId),
    countIssues(userId, ['reported', 'under_review']),
    countIssues(userId, ['verified', 'assigned', 'in_progress']),
    countIssues(userId, ['resolved']),
  ]);
  return { total, pending, inProgress, resolved };
}

export async function getRecentActivity(userId: string, limit = 6): Promise<StatusHistoryEntry[]> {
  const { data, error } = await getSupabase()
    .from('status_history')
    .select('*, issues!inner(reference_number, title, reported_by)')
    .eq('issues.reported_by', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as StatusHistoryEntry[];
}

export async function getMyIssueStatusBreakdown(userId: string) {
  const { data, error } = await getSupabase()
    .from('issues')
    .select('id, status, category')
    .eq('reported_by', userId);
  if (error) throw error;
  return (data ?? []) as Pick<Issue, 'id' | 'status' | 'category'>[];
}

export interface PlatformStats {
  total_issues: number;
  resolved_issues: number;
  citizens: number;
  departments: number;
  category_counts: Record<string, number>;
}

export async function getPlatformStats(): Promise<PlatformStats> {
  const { data, error } = await getSupabase().rpc('platform_stats');
  if (error) throw error;
  const raw = (data ?? {}) as Partial<PlatformStats>;
  return {
    total_issues: Number(raw.total_issues ?? 0),
    resolved_issues: Number(raw.resolved_issues ?? 0),
    citizens: Number(raw.citizens ?? 0),
    departments: Number(raw.departments ?? 0),
    category_counts: (raw.category_counts ?? {}) as Record<string, number>,
  };
}

/**
 * Super Admin console data. The database function raises 42501 unless the
 * caller's own profile is the recorded owner, so a stolen URL or a direct REST
 * call from another account returns an error, never data.
 */
export async function getSuperAdminOverview(): Promise<SuperAdminOverview> {
  const { data, error } = await getSupabase().rpc('super_admin_overview');
  if (error) throw error;
  return data as SuperAdminOverview;
}

export async function setResolutionEvidence(issueId: string, url: string): Promise<void> {
  const { error } = await getSupabase()
    .from('issues')
    .update({ resolution_image_url: url })
    .eq('id', issueId);
  if (error) throw error;
}

export interface FeedbackComment extends Comment {
  issue: { id: string; reference_number: string; title: string } | null;
}

export async function getRecentComments(limit = 5): Promise<FeedbackComment[]> {
  const { data, error } = await getSupabase()
    .from('comments')
    .select('*, issue:issues!inner(id, reference_number, title)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as FeedbackComment[];
}

export async function listDepartments(): Promise<Department[]> {
  const { data, error } = await getSupabase().from('departments').select('*').order('name');
  if (error) throw error;
  return (data ?? []) as Department[];
}

export async function getAllIssues(): Promise<Issue[]> {
  const { data, error } = await getSupabase()
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Issue[];
}

export async function updateIssueStatus(params: {
  issueId: string;
  status: IssueStatus;
  remarks?: string | null;
  departmentId?: string | null;
}): Promise<void> {
  const { error } = await getSupabase().rpc('update_issue_status', {
    p_issue_id: params.issueId,
    p_new_status: params.status,
    p_remarks: params.remarks?.trim() ? params.remarks.trim() : null,
    p_department: params.departmentId ?? null,
  });
  if (error) throw error;
}

export async function assignIssueToDepartment(issueId: string, departmentId: string): Promise<void> {
  const { error } = await getSupabase().rpc('assign_issue', {
    p_issue_id: issueId,
    p_department: departmentId,
  });
  if (error) throw error;
}

export async function updateProfileName(userId: string, fullName: string): Promise<Profile> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .update({ full_name: fullName.trim() })
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return data as Profile;
}
