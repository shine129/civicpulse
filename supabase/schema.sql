-- ============================================================================
--  CivicPulse — PostgreSQL / Supabase schema
--  Run this entire file in: Supabase Dashboard -> SQL Editor -> New query
--  The script is idempotent, so it is safe to run more than once.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
--  1. Departments
-- ----------------------------------------------------------------------------
create table if not exists public.departments (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
--  2. Profiles (exactly one row per authenticated user)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  -- Collected at registration only. Nullable so pre-existing accounts stay valid.
  username      text check (username is null or username ~ '^[a-z0-9_.-]{3,20}$'),
  full_name     text not null default 'Citizen',
  email         text not null,
  role          text not null default 'citizen'
                  check (role in ('citizen', 'staff', 'admin')),
  department_id uuid references public.departments (id) on delete set null,
  created_at    timestamptz not null default now()
);

-- Projects created before usernames existed: add the column without rewriting rows.
alter table public.profiles add column if not exists username text;

create unique index if not exists profiles_username_unique
  on public.profiles (lower(username))
  where username is not null;

create index if not exists profiles_role_idx       on public.profiles (role);
create index if not exists profiles_department_idx on public.profiles (department_id);

-- ----------------------------------------------------------------------------
--  3. Issue reference numbers: CP-001001, CP-001002, ...
-- ----------------------------------------------------------------------------
create sequence if not exists public.issue_reference_seq start 1001;

-- ----------------------------------------------------------------------------
--  4. Issues
-- ----------------------------------------------------------------------------
create table if not exists public.issues (
  id                   uuid primary key default gen_random_uuid(),
  reference_number     text not null unique
                         default ('CP-' || lpad(nextval('public.issue_reference_seq')::text, 6, '0')),
  title                text not null check (char_length(btrim(title)) between 6 and 140),
  description          text not null check (char_length(btrim(description)) between 20 and 4000),
  category             text not null default 'roads'
                         check (category in ('roads', 'garbage', 'water', 'streetlights',
                                             'drainage', 'sanitation', 'traffic', 'parks')),
  location             text not null check (char_length(btrim(location)) between 3 and 200),
  latitude             double precision check (latitude is null or latitude between -90 and 90),
  longitude            double precision check (longitude is null or longitude between -180 and 180),
  image_url            text,
  status               text not null default 'reported'
                         check (status in ('reported', 'under_review', 'verified',
                                           'assigned', 'in_progress', 'resolved')),
  reported_by          uuid not null references public.profiles (id) on delete cascade,
  reporter_name        text not null default 'Citizen',
  assigned_department  uuid references public.departments (id) on delete set null,
  resolution_image_url text,
  resolved_at          timestamptz,
  is_demo              boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists issues_status_idx         on public.issues (status);
create index if not exists issues_category_idx       on public.issues (category);
create index if not exists issues_created_at_idx     on public.issues (created_at desc);
create index if not exists issues_reported_by_idx    on public.issues (reported_by);
create index if not exists issues_department_idx     on public.issues (assigned_department);
create index if not exists issues_status_created_idx on public.issues (status, created_at desc);

-- ----------------------------------------------------------------------------
--  5. Comments
-- ----------------------------------------------------------------------------
create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  issue_id    uuid not null references public.issues (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  author_name text not null default 'Citizen',
  content     text not null check (char_length(btrim(content)) between 1 and 2000),
  created_at  timestamptz not null default now()
);

create index if not exists comments_issue_idx on public.comments (issue_id, created_at);

-- ----------------------------------------------------------------------------
--  6. Votes (one support per citizen per report)
-- ----------------------------------------------------------------------------
create table if not exists public.votes (
  id         uuid primary key default gen_random_uuid(),
  issue_id   uuid not null references public.issues (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint votes_unique_per_user unique (issue_id, user_id)
);

create index if not exists votes_issue_idx on public.votes (issue_id);

-- ----------------------------------------------------------------------------
--  7. Status history (audit trail)
-- ----------------------------------------------------------------------------
create table if not exists public.status_history (
  id               uuid primary key default gen_random_uuid(),
  issue_id         uuid not null references public.issues (id) on delete cascade,
  previous_status  text check (previous_status is null or previous_status in
                     ('reported', 'under_review', 'verified', 'assigned', 'in_progress', 'resolved')),
  new_status       text not null check (new_status in
                     ('reported', 'under_review', 'verified', 'assigned', 'in_progress', 'resolved')),
  updated_by       uuid references public.profiles (id) on delete set null,
  updated_by_name  text,
  remarks          text,
  created_at       timestamptz not null default now()
);

create index if not exists status_history_issue_idx on public.status_history (issue_id, created_at);

-- ----------------------------------------------------------------------------
--  8. Notifications
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  issue_id   uuid references public.issues (id) on delete cascade,
  message    text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- ============================================================================
--  HELPER FUNCTIONS
-- ============================================================================

-- "Ananya Sharma" -> "Ananya S."  (public reporter privacy)
create or replace function public.mask_name(input text)
returns text
language plpgsql
immutable
as $$
declare
  parts text[];
begin
  if input is null or btrim(input) = '' then
    return 'Citizen';
  end if;

  parts := string_to_array(btrim(regexp_replace(input, '\s+', ' ', 'g')), ' ');
  if coalesce(array_length(parts, 1), 0) = 0 then
    return 'Citizen';
  end if;
  if array_length(parts, 1) = 1 then
    return parts[1];
  end if;

  return parts[1] || ' ' || upper(left(parts[array_length(parts, 1)], 1)) || '.';
end;
$$;

-- Role of the caller, read with definer rights so RLS cannot block it.
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'anon');
$$;

create or replace function public.current_user_department()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select department_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role() = 'admin';
$$;

-- ============================================================================
--  USERNAME AVAILABILITY (registration only) — boolean, never an email address
--  Sign-in is email + password; there is deliberately no public username ->
--  email lookup function, because that would leak every user's address.
-- ============================================================================
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1
      from public.profiles p
     where p.username is not null
       and lower(p.username) = lower(btrim(p_username))
  );
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

-- ============================================================================
--  TRIGGERS — keep data consistent without trusting the browser
-- ============================================================================

-- updated_at timestamp
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists issues_touch_updated_at on public.issues;
create trigger issues_touch_updated_at
  before update on public.issues
  for each row execute function public.touch_updated_at();

-- Create a profile whenever Supabase Auth creates a user, always as a citizen.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name     text;
  v_username text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Citizen'
  );

  v_username := nullif(lower(btrim(new.raw_user_meta_data ->> 'username')), '');

  if v_username is not null and v_username !~ '^[a-z0-9_.-]{3,20}$' then
    raise exception 'invalid_username'
      using errcode = '22023',
            hint = 'Usernames must be 3-20 characters: a-z, 0-9, underscore, dot or dash.';
  end if;

  insert into public.profiles (id, username, full_name, email, role)
  values (new.id, v_username, v_name, coalesce(new.email, ''), 'citizen')
  on conflict (id) do nothing;

  return new;
exception
  when unique_violation then
    raise exception 'username_taken'
      using errcode = '23505',
            hint = 'That username is already taken. Choose another one.';
end;
$$;

revoke all on function public.handle_new_user() from public;
revoke execute on function public.handle_new_user() from anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Store only a shortened reporter name on the public issue row.
create or replace function public.set_reporter_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.reported_by is not null then
    select public.mask_name(full_name)
      into new.reporter_name
      from public.profiles
     where id = new.reported_by;
  end if;

  if new.reporter_name is null or btrim(new.reporter_name) = '' then
    new.reporter_name := 'Citizen';
  end if;

  return new;
end;
$$;

drop trigger if exists issues_set_reporter_name on public.issues;
create trigger issues_set_reporter_name
  before insert on public.issues
  for each row execute function public.set_reporter_name();

-- Same privacy rule for comment authors.
create or replace function public.set_comment_author_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select public.mask_name(full_name)
    into new.author_name
    from public.profiles
   where id = new.user_id;

  if new.author_name is null or btrim(new.author_name) = '' then
    new.author_name := 'Citizen';
  end if;

  return new;
end;
$$;

drop trigger if exists comments_set_author_name on public.comments;
create trigger comments_set_author_name
  before insert on public.comments
  for each row execute function public.set_comment_author_name();

-- Users may edit their own name, but never their own role or department.
create or replace function public.guard_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Direct SQL / service role (no JWT) and administrators bypass these checks.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'Only administrators can change roles';
  end if;

  if new.department_id is distinct from old.department_id then
    raise exception 'Only administrators can change department assignments';
  end if;

  new.id         := old.id;
  new.email      := old.email;
  new.created_at := old.created_at;

  return new;
end;
$$;

drop trigger if exists profiles_guard_fields on public.profiles;
create trigger profiles_guard_fields
  before update on public.profiles
  for each row execute function public.guard_profile_fields();

-- Citizens can edit their own open report content; official fields are protected.
create or replace function public.guard_issue_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor      uuid := auth.uid();
  v_department uuid;
begin
  if v_actor is null or public.is_admin() then
    return new;
  end if;

  select department_id into v_department
    from public.profiles
   where id = v_actor;

  -- Assigned department staff may progress the work order and add evidence only.
  if public.current_user_role() = 'staff'
     and old.assigned_department is not null
     and old.assigned_department = v_department then
    new.reference_number    := old.reference_number;
    new.title               := old.title;
    new.description         := old.description;
    new.category            := old.category;
    new.location            := old.location;
    new.latitude            := old.latitude;
    new.longitude           := old.longitude;
    new.image_url           := old.image_url;
    new.reported_by         := old.reported_by;
    new.reporter_name       := old.reporter_name;
    new.assigned_department := old.assigned_department;
    new.created_at          := old.created_at;
    return new;
  end if;

  -- Citizens editing their own report.
  new.reference_number := old.reference_number;
  new.reported_by      := old.reported_by;
  new.reporter_name    := old.reporter_name;
  new.created_at       := old.created_at;

  if new.status is distinct from old.status
     or new.assigned_department is distinct from old.assigned_department
     or new.resolution_image_url is distinct from old.resolution_image_url
     or new.resolved_at is distinct from old.resolved_at then
    raise exception 'Only municipal officers can change official report fields';
  end if;

  return new;
end;
$$;

drop trigger if exists issues_guard_fields on public.issues;
create trigger issues_guard_fields
  before update on public.issues
  for each row execute function public.guard_issue_fields();

-- Notify the reporter when somebody comments on their report.
create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reporter  uuid;
  v_reference text;
begin
  select reported_by, reference_number
    into v_reporter, v_reference
    from public.issues
   where id = new.issue_id;

  if v_reporter is not null and v_reporter is distinct from new.user_id then
    insert into public.notifications (user_id, issue_id, message)
    values (
      v_reporter,
      new.issue_id,
      format('%s commented on your report %s.', new.author_name, coalesce(v_reference, ''))
    );
  end if;

  return new;
end;
$$;

drop trigger if exists comments_notify on public.comments;
create trigger comments_notify
  after insert on public.comments
  for each row execute function public.notify_on_comment();

-- ============================================================================
--  OFFICIAL WORKFLOW RPCs (role checks happen inside the database)
-- ============================================================================

create or replace function public.update_issue_status(
  p_issue_id  uuid,
  p_new_status text,
  p_remarks    text default null,
  p_department uuid default null
)
returns public.issues
language plpgsql
security definer
set search_path = public
as $$
declare
  v_issue       public.issues;
  v_previous    text;
  v_role        text;
  v_department  uuid;
  v_actor_name  text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_issue from public.issues where id = p_issue_id;
  if not found then
    raise exception 'Issue not found';
  end if;

  v_role := public.current_user_role();

  if v_role not in ('admin', 'staff') then
    raise exception 'Not authorised to update issue status';
  end if;

  if p_new_status not in ('reported', 'under_review', 'verified', 'assigned', 'in_progress', 'resolved') then
    raise exception 'Invalid status value';
  end if;

  select department_id into v_department from public.profiles where id = auth.uid();

  if v_role = 'staff' then
    if p_new_status not in ('in_progress', 'resolved') then
      raise exception 'Department staff can only mark work in progress or completed';
    end if;
    if v_issue.assigned_department is null
       or v_issue.assigned_department is distinct from v_department then
      raise exception 'This issue is not assigned to your department';
    end if;
  end if;

  v_previous := v_issue.status;

  update public.issues
     set status = p_new_status,
         assigned_department = coalesce(p_department, assigned_department),
         resolved_at = case when p_new_status = 'resolved' then now() else null end
   where id = p_issue_id
  returning * into v_issue;

  select coalesce(full_name, 'Municipal officer')
    into v_actor_name
    from public.profiles
   where id = auth.uid();

  insert into public.status_history
    (issue_id, previous_status, new_status, updated_by, updated_by_name, remarks)
  values
    (p_issue_id, v_previous, p_new_status, auth.uid(), v_actor_name, nullif(btrim(p_remarks), ''));

  if v_issue.reported_by is distinct from auth.uid() then
    insert into public.notifications (user_id, issue_id, message)
    values (
      v_issue.reported_by,
      p_issue_id,
      format('Report %s is now "%s".', v_issue.reference_number,
             initcap(replace(p_new_status, '_', ' ')))
    );
  end if;

  return v_issue;
end;
$$;

create or replace function public.assign_issue(p_issue_id uuid, p_department uuid)
returns public.issues
language plpgsql
security definer
set search_path = public
as $$
declare
  v_issue           public.issues;
  v_previous        text;
  v_department_name text;
  v_actor_name      text;
begin
  if auth.uid() is null or public.current_user_role() <> 'admin' then
    raise exception 'Only administrators can assign departments';
  end if;

  select * into v_issue from public.issues where id = p_issue_id;
  if not found then
    raise exception 'Issue not found';
  end if;

  select name into v_department_name from public.departments where id = p_department;
  if v_department_name is null then
    raise exception 'Department not found';
  end if;

  v_previous := v_issue.status;

  update public.issues
     set assigned_department = p_department,
         status = case
                    when v_previous in ('reported', 'under_review', 'verified') then 'assigned'
                    else v_previous
                  end,
         resolved_at = case when v_previous = 'resolved' then v_issue.resolved_at else null end
   where id = p_issue_id
  returning * into v_issue;

  select coalesce(full_name, 'Administrator')
    into v_actor_name
    from public.profiles
   where id = auth.uid();

  insert into public.status_history
    (issue_id, previous_status, new_status, updated_by, updated_by_name, remarks)
  values
    (p_issue_id, v_previous, v_issue.status, auth.uid(), v_actor_name,
     format('Assigned to %s.', v_department_name));

  insert into public.notifications (user_id, issue_id, message)
  values (
    v_issue.reported_by,
    p_issue_id,
    format('Report %s was assigned to %s.', v_issue.reference_number, v_department_name)
  );

  insert into public.notifications (user_id, issue_id, message)
  select p.id, p_issue_id, format('New work order %s: %s', v_issue.reference_number, v_issue.title)
    from public.profiles p
   where p.role = 'staff'
     and p.department_id = p_department;

  return v_issue;
end;
$$;

-- Aggregate figures for the public landing page. No personal data is exposed.
create or replace function public.platform_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total_issues',    (select count(*) from public.issues),
    'resolved_issues', (select count(*) from public.issues where status = 'resolved'),
    'citizens',        (select count(*) from public.profiles where role = 'citizen'),
    'departments',     (select count(*) from public.departments),
    'category_counts', (
      select coalesce(jsonb_object_agg(category, total), '{}'::jsonb)
        from (select category, count(*) as total from public.issues group by category) counts
    )
  );
$$;

-- ============================================================================
--  ROW LEVEL SECURITY
-- ============================================================================

alter table public.profiles       enable row level security;
alter table public.issues         enable row level security;
alter table public.comments       enable row level security;
alter table public.votes          enable row level security;
alter table public.status_history enable row level security;
alter table public.notifications  enable row level security;
alter table public.departments    enable row level security;

-- ---------------------------------------------------------------- profiles --
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
  for insert to authenticated
  with check (auth.uid() = id and role = 'citizen');

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- ------------------------------------------------------------------ issues --
drop policy if exists issues_public_read on public.issues;
create policy issues_public_read on public.issues
  for select to anon, authenticated
  using (true);

drop policy if exists issues_insert_own on public.issues;
create policy issues_insert_own on public.issues
  for insert to authenticated
  with check (
    auth.uid() = reported_by
    and status = 'reported'
    and assigned_department is null
    and resolved_at is null
    and resolution_image_url is null
  );

drop policy if exists issues_update_admin on public.issues;
create policy issues_update_admin on public.issues
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists issues_update_staff on public.issues;
create policy issues_update_staff on public.issues
  for update to authenticated
  using (
    public.current_user_role() = 'staff'
    and assigned_department is not null
    and assigned_department = (select p.department_id from public.profiles p where p.id = auth.uid())
  )
  with check (
    public.current_user_role() = 'staff'
    and assigned_department = (select p.department_id from public.profiles p where p.id = auth.uid())
  );

drop policy if exists issues_update_own_open on public.issues;
create policy issues_update_own_open on public.issues
  for update to authenticated
  using (auth.uid() = reported_by and status in ('reported', 'under_review'))
  with check (auth.uid() = reported_by and status in ('reported', 'under_review'));

-- ---------------------------------------------------------------- comments --
drop policy if exists comments_public_read on public.comments;
create policy comments_public_read on public.comments
  for select to anon, authenticated
  using (true);

drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_own on public.comments
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists comments_delete_own on public.comments;
create policy comments_delete_own on public.comments
  for delete to authenticated
  using (auth.uid() = user_id);

-- ------------------------------------------------------------------- votes --
drop policy if exists votes_public_read on public.votes;
create policy votes_public_read on public.votes
  for select to anon, authenticated
  using (true);

drop policy if exists votes_insert_own on public.votes;
create policy votes_insert_own on public.votes
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists votes_delete_own on public.votes;
create policy votes_delete_own on public.votes
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------- status_history --
drop policy if exists status_history_public_read on public.status_history;
create policy status_history_public_read on public.status_history
  for select to anon, authenticated
  using (true);

drop policy if exists status_history_insert_admin on public.status_history;
create policy status_history_insert_admin on public.status_history
  for insert to authenticated
  with check (public.is_admin());

-- ----------------------------------------------------------- notifications --
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists notifications_delete_own on public.notifications;
create policy notifications_delete_own on public.notifications
  for delete to authenticated
  using (auth.uid() = user_id);

-- ------------------------------------------------------------- departments --
drop policy if exists departments_public_read on public.departments;
create policy departments_public_read on public.departments
  for select to anon, authenticated
  using (true);

drop policy if exists departments_admin_write on public.departments;
create policy departments_admin_write on public.departments
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
--  GRANTS (RLS still decides which rows are visible)
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select on public.issues, public.comments, public.votes,
                public.status_history, public.departments
  to anon;

grant select, insert, update, delete on
      public.profiles, public.issues, public.comments, public.votes,
      public.status_history, public.notifications, public.departments
  to authenticated;

grant usage, select on sequence public.issue_reference_seq to authenticated;

revoke all on function public.update_issue_status(uuid, text, text, uuid) from public, anon;
grant execute on function public.update_issue_status(uuid, text, text, uuid) to authenticated;

revoke all on function public.assign_issue(uuid, uuid) from public, anon;
grant execute on function public.assign_issue(uuid, uuid) to authenticated;

grant execute on function public.platform_stats() to anon, authenticated;
grant execute on function public.mask_name(text) to anon, authenticated;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.current_user_department() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ============================================================================
--  STORAGE — issue photographs
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('issue-images', 'issue-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists issue_images_public_read on storage.objects;
create policy issue_images_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'issue-images');

drop policy if exists issue_images_user_insert on storage.objects;
create policy issue_images_user_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'issue-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists issue_images_user_update on storage.objects;
create policy issue_images_user_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'issue-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'issue-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists issue_images_user_delete on storage.objects;
create policy issue_images_user_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'issue-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
--  Done. Next steps:
--   1. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env
--   2. Restart the dev server
--   3. Register an account in the app
--   4. Optionally run ../supabase/seed.sql for demonstration data
--   5. Promote a demo administrator (see README.md)
-- ============================================================================
