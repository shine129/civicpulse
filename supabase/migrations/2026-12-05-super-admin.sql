-- ============================================================================
--  CivicPulse — migration: exclusive Super Admin
--  Run ONCE in: Supabase Dashboard -> SQL Editor -> New query -> Run
--
--  What this migration does
--    1. Extends the profiles.role constraint to include 'super_admin' without
--       rewriting any existing row (citizens, staff and admins are untouched).
--    2. Creates public.platform_owner: exactly one row, naming the only account
--       that may hold super_admin. Never writable from the browser.
--    3. Creates public.role_audit_log: every role change is recorded.
--    4. Adds public.is_super_admin() and widens public.is_admin() so existing
--       admin policies keep working for the owner.
--    5. Hardens public.guard_profile_fields(): the super_admin role cannot be
--       granted, taken or spoofed from the application by ANY role.
--    6. Adds protected functions grant_super_admin() / revoke_super_admin()
--       that are NOT executable by anon or authenticated (SQL editor only),
--       and public.super_admin_overview() which re-checks the role in the
--       database before returning any data.
--    7. Re-creates the two workflow RPCs with super_admin included.
--
--  It is idempotent: running it twice changes nothing the second time.
--  It does not delete data, does not create a public registration path and
--  does not rely on the frontend for any authorization decision.
-- ============================================================================

begin;

do $$
begin
  if to_regclass('public.profiles') is null then
    raise exception 'public.profiles is missing — run supabase/schema.sql first';
  end if;
  if to_regclass('public.platform_owner') is null then
    null;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
--  1. Role constraint: add 'super_admin'
--     The old constraint is replaced, not the column: no row is rewritten and
--     no existing value becomes invalid.
-- ----------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('citizen', 'staff', 'admin', 'super_admin'));

comment on column public.profiles.role is
  'citizen | staff | admin | super_admin. super_admin is granted only by public.grant_super_admin() from the SQL editor.';

-- ----------------------------------------------------------------------------
--  2. The single owner record
--     `id` is a boolean primary key fixed to true, so the table can never hold
--     more than one row. That is what makes the role exclusive.
-- ----------------------------------------------------------------------------
create table if not exists public.platform_owner (
  id          boolean     primary key default true check (id),
  user_id     uuid        not null references public.profiles (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  assigned_by uuid,
  note        text
);

comment on table public.platform_owner is
  'Exactly one row. Names the Supabase Auth user that holds the exclusive super_admin role.';

alter table public.platform_owner enable row level security;
revoke all on public.platform_owner from anon, authenticated;
grant select on public.platform_owner to authenticated;

drop policy if exists platform_owner_select_self on public.platform_owner;
create policy platform_owner_select_self on public.platform_owner
  for select to authenticated
  using (user_id = auth.uid());

-- No insert/update/delete policy exists on purpose: the browser cannot write
-- this table. Only the SECURITY DEFINER functions below (project owner) can.

-- ----------------------------------------------------------------------------
--  3. Role audit log
-- ----------------------------------------------------------------------------
create table if not exists public.role_audit_log (
  id         bigserial   primary key,
  profile_id uuid        not null,
  old_role   text,
  new_role   text        not null,
  actor_id   uuid,
  actor_role text,
  changed_at timestamptz not null default now()
);

alter table public.role_audit_log enable row level security;
revoke all on public.role_audit_log from anon, authenticated;
grant select on public.role_audit_log to authenticated;

-- The read policy for this table is created after public.is_super_admin()
-- below, because policy expressions are validated when they are created.

-- ----------------------------------------------------------------------------
--  4. Role helpers
-- ----------------------------------------------------------------------------
-- True only when the caller's profile says super_admin AND that same account is
-- the recorded owner. Two independent facts must agree, so a stray role value
-- on another profile can never grant access.
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profiles p
      join public.platform_owner o on o.user_id = p.id and o.id
     where p.id = auth.uid()
       and p.role = 'super_admin'
  );
$$;

-- Existing admin policies now also cover the owner (one place to change).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role() in ('admin', 'super_admin');
$$;

-- Read policy for the audit trail: super admin only (created here so that the
-- function above exists when the expression is parsed).
drop policy if exists role_audit_log_super_admin_read on public.role_audit_log;
create policy role_audit_log_super_admin_read on public.role_audit_log
  for select to authenticated
  using (public.is_super_admin());

-- ----------------------------------------------------------------------------
--  5. Profile field guard (replaces the previous version)
--     · super_admin can never be granted, revoked or spoofed from the app.
--     · citizen / staff still cannot change their own role or department.
--     · admins may manage citizen / staff / admin, but never super_admin.
--     · every role change is written to the audit log.
-- ----------------------------------------------------------------------------
create or replace function public.guard_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and (new.role = 'super_admin' or old.role = 'super_admin') then

    -- Any request that carries a user JWT is a browser request.
    if auth.uid() is not null then
      raise exception 'The super admin role cannot be changed from the application'
        using errcode = '42501';
    end if;

    -- Promotion must go through grant_super_admin(), which creates the owner
    -- row first. A bare UPDATE cannot produce an unbacked super_admin.
    if new.role = 'super_admin'
       and not exists (select 1 from public.platform_owner o where o.user_id = new.id) then
      raise exception 'Use public.grant_super_admin(...) to assign the super admin role';
    end if;

    -- Demotion must go through revoke_super_admin(), which removes the owner
    -- row first.
    if old.role = 'super_admin'
       and exists (select 1 from public.platform_owner o where o.user_id = old.id) then
      raise exception 'Use public.revoke_super_admin() to remove the super admin role';
    end if;
  end if;

  if new.role is distinct from old.role then
    insert into public.role_audit_log (profile_id, old_role, new_role, actor_id, actor_role)
    values (
      new.id,
      old.role,
      new.role,
      auth.uid(),
      case when auth.uid() is null then 'sql_or_service_role' else public.current_user_role() end
    );
  end if;

  -- Direct SQL / service role (no JWT) and administrators bypass the rest.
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

-- ----------------------------------------------------------------------------
--  6. Protected operations (SQL editor / service role only)
-- ----------------------------------------------------------------------------

-- Assign the exclusive super_admin role to one account.
-- Safe to re-run for the same account; refuses a second owner.
create or replace function public.grant_super_admin(p_user_id uuid, p_note text default null)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_owner   uuid;
begin
  if p_user_id is null then
    raise exception 'A user id (uuid) is required';
  end if;

  select * into v_profile from public.profiles where id = p_user_id;
  if not found then
    raise exception 'No profile exists for %. Register in the app first, then run this again.', p_user_id;
  end if;

  select user_id into v_owner from public.platform_owner where id for update;
  if found and v_owner is distinct from p_user_id then
    raise exception 'Another account (%) already holds super admin. Run public.revoke_super_admin() first.', v_owner;
  end if;

  -- Owner row first: the profile trigger only allows a super_admin promotion
  -- when the owner record already points at that account.
  insert into public.platform_owner (id, user_id, assigned_at, assigned_by, note)
  values (true, p_user_id, now(), auth.uid(), nullif(btrim(coalesce(p_note, '')), ''))
  on conflict (id) do update
    set user_id     = excluded.user_id,
        assigned_at = now(),
        assigned_by = excluded.assigned_by,
        note        = excluded.note;

  update public.profiles
     set role = 'super_admin',
         department_id = null
   where id = p_user_id
  returning * into v_profile;

  return v_profile;
end;
$$;

-- Remove the role and the owner record together.
create or replace function public.revoke_super_admin()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
begin
  select user_id into v_user from public.platform_owner where id for update;
  if v_user is null then
    raise exception 'No super admin is assigned';
  end if;

  -- Owner row first: the profile trigger only allows a demotion once the
  -- owner record is gone.
  delete from public.platform_owner where id;

  update public.profiles
     set role = case when role = 'super_admin' then 'citizen' else role end
   where id = v_user;
end;
$$;

comment on function public.grant_super_admin(uuid, text) is
  'SQL-editor only. Grants the exclusive super_admin role to one existing profile.';
comment on function public.revoke_super_admin() is
  'SQL-editor only. Removes the exclusive super_admin role and owner record.';

-- ----------------------------------------------------------------------------
--  7. Super Admin read model — re-authorised inside the database
-- ----------------------------------------------------------------------------
create or replace function public.super_admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Super admin access required'
      using errcode = '42501';
  end if;

  return jsonb_build_object(
    'owner', (
      select jsonb_build_object(
               'user_id',     o.user_id,
               'email',       p.email,
               'full_name',   p.full_name,
               'assigned_at', o.assigned_at,
               'note',        o.note)
        from public.platform_owner o
        join public.profiles p on p.id = o.user_id
       where o.id
    ),
    'totals', jsonb_build_object(
      'profiles',     (select count(*) from public.profiles),
      'citizens',     (select count(*) from public.profiles where role = 'citizen'),
      'staff',        (select count(*) from public.profiles where role = 'staff'),
      'admins',       (select count(*) from public.profiles where role = 'admin'),
      'super_admins', (select count(*) from public.profiles where role = 'super_admin'),
      'issues',       (select count(*) from public.issues),
      'resolved',     (select count(*) from public.issues where status = 'resolved')
    ),
    'users', coalesce((
      select jsonb_agg(row_to_json(u) order by u.created_at desc)
        from (
          select id, full_name, email, role, department_id, created_at
            from public.profiles
           order by created_at desc
           limit 50
        ) u
    ), '[]'::jsonb),
    'role_changes', coalesce((
      select jsonb_agg(row_to_json(a) order by a.changed_at desc)
        from (
          select id, profile_id, old_role, new_role, actor_id, actor_role, changed_at
            from public.role_audit_log
           order by changed_at desc
           limit 25
        ) a
    ), '[]'::jsonb)
  );
end;
$$;

-- ----------------------------------------------------------------------------
--  8. Workflow RPCs, re-created to include super_admin
-- ----------------------------------------------------------------------------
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

  if v_role not in ('admin', 'super_admin', 'staff') then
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
  if auth.uid() is null or not public.is_admin() then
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

-- ----------------------------------------------------------------------------
--  9. Privileges
--     The two grant/revoke functions are deliberately NOT executable by anon
--     or authenticated: only the SQL editor / service role can call them.
-- ----------------------------------------------------------------------------
revoke all on function public.grant_super_admin(uuid, text) from public, anon, authenticated;
revoke all on function public.revoke_super_admin() from public, anon, authenticated;

revoke all on function public.super_admin_overview() from public, anon;
grant execute on function public.super_admin_overview() to authenticated;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.update_issue_status(uuid, text, text, uuid) to authenticated;
grant execute on function public.assign_issue(uuid, uuid) to authenticated;

commit;

-- ============================================================================
--  Assign the role to YOUR account (SQL editor only, after you have registered)
--
--  a) Find your Supabase Auth UUID (either way works):
--       select id, email, role from public.profiles order by created_at;
--     or in the app: sign in -> Profile -> Account ID (with a copy button).
--
--  b) Grant the exclusive super_admin role:
--       select public.grant_super_admin(
--         (select id from public.profiles where email = 'you@example.com'),
--         'primary owner'
--       );
--     or straight by UUID:
--       select public.grant_super_admin('00000000-0000-0000-0000-000000000000');
--
--  c) Verify:
--       select public.is_super_admin();   -- run while signed in only
--       select * from public.platform_owner;
--
--  d) Remove it if ever needed:
--       select public.revoke_super_admin();
-- ============================================================================
