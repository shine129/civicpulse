export type Role = 'citizen' | 'staff' | 'admin' | 'super_admin';

export type IssueStatus =
  | 'reported'
  | 'under_review'
  | 'verified'
  | 'assigned'
  | 'in_progress'
  | 'resolved';

export type IssueCategory =
  | 'roads'
  | 'garbage'
  | 'water'
  | 'streetlights'
  | 'drainage'
  | 'sanitation'
  | 'traffic'
  | 'parks';

export interface Profile {
  id: string;
  username: string | null;
  full_name: string;
  email: string;
  role: Role;
  department_id: string | null;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface Issue {
  id: string;
  reference_number: string;
  title: string;
  description: string;
  category: IssueCategory;
  location: string;
  latitude: number | null;
  longitude: number | null;
  image_url: string | null;
  status: IssueStatus;
  reported_by: string;
  reporter_name: string;
  assigned_department: string | null;
  resolution_image_url: string | null;
  resolved_at: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

/** An issue row joined with its support count (and optional department). */
export interface IssueWithMeta extends Issue {
  supporters: number;
  department?: Department | null;
}

export interface Comment {
  id: string;
  issue_id: string;
  user_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface StatusHistoryEntry {
  id: string;
  issue_id: string;
  previous_status: IssueStatus | null;
  new_status: IssueStatus;
  updated_by: string | null;
  updated_by_name: string | null;
  remarks: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  issue_id: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface IssueDetail {
  issue: IssueWithMeta;
  comments: Comment[];
  history: StatusHistoryEntry[];
  hasVoted: boolean;
}

export interface CitizenStats {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
}

export interface AdminStats {
  total: number;
  pending: number;
  verified: number;
  inProgress: number;
  resolved: number;
  resolutionRate: number;
}

/** Returned by the database-authorised RPC public.super_admin_overview(). */
export interface SuperAdminOverview {
  owner: {
    user_id: string;
    email: string | null;
    full_name: string | null;
    assigned_at: string;
    note: string | null;
  } | null;
  totals: {
    profiles: number;
    citizens: number;
    staff: number;
    admins: number;
    super_admins: number;
    issues: number;
    resolved: number;
  };
  users: Array<{
    id: string;
    full_name: string;
    email: string;
    role: Role;
    department_id: string | null;
    created_at: string;
  }>;
  role_changes: Array<{
    id: number;
    profile_id: string;
    old_role: string | null;
    new_role: string;
    actor_id: string | null;
    actor_role: string | null;
    changed_at: string;
  }>;
}

export interface IssueInput {
  title: string;
  description: string;
  category: IssueCategory;
  location: string;
  latitude: number | null;
  longitude: number | null;
  image_url: string | null;
}
