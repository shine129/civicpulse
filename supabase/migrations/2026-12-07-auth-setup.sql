-- ============================================================================
--  CivicPulse — authentication setup (email + password)
--  Run ONCE in: Supabase Dashboard -> SQL Editor -> New query -> Run
--
--  This is the only database change the authentication system needs.
--
--  What it does:
--    1. Adds public.profiles.username (nullable, so existing accounts keep
--       working and no row is rewritten).
--    2. Adds a username format rule and case-insensitive uniqueness.
--    3. Recreates public.handle_new_user() so every new auth user gets exactly
--       one profile row with role = 'citizen'.
--    4. Keeps one small helper, public.is_username_available(text), which
--       returns only a boolean so the registration form can say "that username
--       is taken" instead of a generic database error.
--    5. Drops the old get_email_by_username() lookup if it ever exists.
--
--  What it never does:
--    * Creates, updates or deletes no users, profiles, complaints, comments,
--      votes or role information.
--    * Cannot change a role: profiles_guard_fields() + is_admin() still decide,
--      and is_admin() is true only for a profile whose role is 'admin'.
--
--  Idempotent: safe to run more than once.
--
--  After running this, also turn OFF email confirmation in the dashboard:
--    Authentication -> Providers -> Email -> "Confirm email" = off
--  so a new member can sign in immediately.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Username column
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists username text;

-- ---------------------------------------------------------------------------
-- 2. Username format + case-insensitive uniqueness
-- ---------------------------------------------------------------------------
do $$
begin
  alter table public.profiles
    add constraint profiles_username_format
    check (username is null or username ~ '^[a-z0-9_.-]{3,20}$');
exception
  when duplicate_object then null;   -- constraint already present
end;
$$;

create unique index if not exists profiles_username_unique
  on public.profiles (lower(username))
  where username is not null;

-- ---------------------------------------------------------------------------
-- 3. One profile per signup, always as a citizen
--    - Copies full_name / username from the signup metadata.
--    - Never overwrites an existing profile row.
--    - SECURITY DEFINER with an empty search_path, and EXECUTE revoked from
--      every client role: only the auth trigger can run it.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 4. Username availability for the registration form (boolean only)
-- ---------------------------------------------------------------------------
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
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

-- ---------------------------------------------------------------------------
-- 5. Remove the old email-returning lookup for good.
--    Username -> email resolution must never happen in an anonymous client.
-- ---------------------------------------------------------------------------
drop function if exists public.get_email_by_username(text);

-- ---------------------------------------------------------------------------
-- 6. Row Level Security must stay on for profiles.
--    (Policies are unchanged: read own row or admin, insert self as citizen,
--    admins may update anyone, everyone else only their own row.)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

commit;

-- ============================================================================
--  Verification (run separately, read-only, AFTER the migration commits)
-- ============================================================================
-- select column_name, is_nullable, data_type
--   from information_schema.columns
--  where table_schema = 'public' and table_name = 'profiles' and column_name = 'username';
--   -> one row: username, YES, text.
--
-- select proname, prosecdef
--   from pg_proc
--  where pronamespace = 'public'::regnamespace
--    and proname in ('handle_new_user', 'is_username_available', 'get_email_by_username');
--   -> exactly two rows: handle_new_user (t) and is_username_available (t).
--
-- select tgname from pg_trigger
--  where tgrelid = 'auth.users'::regclass and tgname = 'on_auth_user_created';
--   -> one row.
--
-- -- Baseline counts; compare before and after any signup test.
-- select
--   (select count(*) from auth.users)       as auth_users,
--   (select count(*) from public.profiles)  as profiles,
--   (select count(*) from public.issues)    as issues,
--   (select count(*) from public.profiles where role = 'citizen') as citizens;
