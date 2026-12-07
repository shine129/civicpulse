-- ============================================================================
--  CivicPulse — verification for the super admin migration
--  Run the blocks one at a time in Supabase SQL Editor and compare the notes.
--  Blocks 1-6 are read-only. Blocks 7-10 are negative tests wrapped in
--  begin/rollback, so they cannot change anything.
-- ============================================================================

-- 1. Exactly one role value should exist per account, and super_admin should
--    appear at most once.
select role, count(*) as accounts
  from public.profiles
 group by role
 order by role;

-- 2. The owner record (should be your account, at most one row).
select o.user_id, p.email, p.role, o.assigned_at, o.note
  from public.platform_owner o
  join public.profiles p on p.id = o.user_id;

-- 3. The role constraint must list all four roles.
select conname, pg_get_constraintdef(oid) as definition
  from pg_constraint
 where conrelid = 'public.profiles'::regclass
   and contype = 'c';

-- 4. Policies on profiles (no policy may allow writing the role directly).
select polname, polcmd, pg_get_expr(polqual, polrelid)        as using_expression,
       pg_get_expr(polwithcheck, polrelid)                    as with_check_expression
  from pg_policy
 where polrelid = 'public.profiles'::regclass;

-- 5. The grant/revoke functions must NOT be executable by clients.
select p.proname,
       has_function_privilege('anon',          p.oid, 'execute') as anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'execute') as authenticated_can_execute
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('grant_super_admin', 'revoke_super_admin', 'super_admin_overview', 'is_super_admin');

-- 6. RLS must be enabled on the two new tables.
select relname, relrowsecurity
  from pg_class
 where relname in ('platform_owner', 'role_audit_log');

-- ----------------------------------------------------------------------------
--  Negative tests. Each block rolls back.
--  Replace <CITIZEN_UUID> with any account that is NOT the super admin.
-- ----------------------------------------------------------------------------

-- 7. A signed-in citizen cannot read the owner table for anyone but themselves.
begin;
  set local role authenticated;
  select set_config('request.jwt.claims',
                    '{"sub":"<CITIZEN_UUID>","role":"authenticated"}', true);
  select * from public.platform_owner;   -- expect 0 rows
  select public.is_super_admin();        -- expect false
rollback;

-- 8. A signed-in citizen cannot promote themselves. Expect:
--    ERROR: Only administrators can change roles
begin;
  set local role authenticated;
  select set_config('request.jwt.claims',
                    '{"sub":"<CITIZEN_UUID>","role":"authenticated"}', true);
  update public.profiles set role = 'citizen' where id = '<CITIZEN_UUID>';  -- allowed, no-op
  update public.profiles set role = 'super_admin' where id = '<CITIZEN_UUID>';
rollback;

-- 9. A signed-in admin cannot promote anyone to super_admin. Expect:
--    ERROR: The super admin role cannot be changed from the application
begin;
  set local role authenticated;
  select set_config('request.jwt.claims',
                    '{"sub":"<ADMIN_UUID>","role":"authenticated"}', true);
  update public.profiles set role = 'super_admin' where id = '<CITIZEN_UUID>';
rollback;

-- 10. A signed-in citizen cannot open the super admin read model or call the
--     protected grant function. Expect 42501 / permission denied for function.
begin;
  set local role authenticated;
  select set_config('request.jwt.claims',
                    '{"sub":"<CITIZEN_UUID>","role":"authenticated"}', true);
  select public.super_admin_overview();            -- expect ERROR 42501
  select public.grant_super_admin('<CITIZEN_UUID>'); -- expect permission denied
rollback;

-- ----------------------------------------------------------------------------
--  HTTP-level equivalent (no SQL editor needed), with a normal user's access
--  token pasted in place of <ACCESS_TOKEN>:
--
--    curl -i "https://<project-ref>.supabase.co/rest/v1/rpc/super_admin_overview" \
--      -H "apikey: <anon-key>" \
--      -H "Authorization: Bearer <ACCESS_TOKEN>" \
--      -H "Content-Type: application/json" -d '{}'
--
--  Expected: 403 with message "Super admin access required".
-- ----------------------------------------------------------------------------
