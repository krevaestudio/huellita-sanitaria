-- Only one signup gets the first-account bootstrap (0018_signup_bootstrap.sql).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(9);

create function pg_temp.first_signup(user_id uuid) returns jsonb language sql as $$
  select public.hook_before_user_created(jsonb_build_object(
    'user', jsonb_build_object('id', user_id, 'email', user_id || '@example.test', 'user_metadata', '{}'::jsonb)
  ))
$$;
create function pg_temp.rejected() returns jsonb language sql as $$
  select jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'signup_requires_invite'))
$$;

-- No accounts yet (deleted inside this rolled-back transaction only).
delete from auth.users;
update public.app_settings set signup_mode = 'invite_only', bootstrap_claimed_at = null;

select is(pg_temp.first_signup('11111111-1111-1111-1111-111111111111'), '{}'::jsonb,
  'the first signup needs no invite');
-- Supabase Auth inserts the account after the hook returns: until then there are still no users.
select is(pg_temp.first_signup('22222222-2222-2222-2222-222222222222'), pg_temp.rejected(),
  'a second signup is rejected even before the first account is stored');

-- The first signup can fail after the hook (e.g. the email could not be sent): it can be retried.
update public.app_settings set bootstrap_claimed_at = now() - interval '59 seconds';
select is(pg_temp.first_signup('33333333-3333-3333-3333-333333333333'), pg_temp.rejected(),
  'the claim holds for a minute');
update public.app_settings set bootstrap_claimed_at = now() - interval '61 seconds';
select is(pg_temp.first_signup('33333333-3333-3333-3333-333333333333'), '{}'::jsonb,
  'after a minute without an account, the first signup can be retried');

insert into auth.users (id, email) values ('33333333-3333-3333-3333-333333333333', 'first@example.test');
update public.app_settings set bootstrap_claimed_at = now() - interval '1 day';
select is(pg_temp.first_signup('44444444-4444-4444-4444-444444444444'), pg_temp.rejected(),
  'once an account exists, an old claim does not reopen the signup');

select ok(has_column_privilege('supabase_auth_admin', 'public.app_settings', 'bootstrap_claimed_at', 'update'),
  'Supabase Auth can record the claim');
-- The test role cannot switch to supabase_auth_admin, so check the policies that let it through RLS.
select set_eq(
  $$ select cmd from pg_policies where schemaname = 'public' and tablename = 'app_settings'
     and roles = '{supabase_auth_admin}' and qual = 'true' $$,
  array['SELECT', 'UPDATE'],
  'row level security lets Supabase Auth read the settings and record the claim');
select ok(not has_column_privilege('supabase_auth_admin', 'public.app_settings', 'signup_mode', 'update'),
  'Supabase Auth cannot change the signup mode');
select ok(not has_table_privilege('authenticated', 'public.app_settings', 'update')
  and not has_table_privilege('anon', 'public.app_settings', 'update'),
  'clients cannot write the settings');

select * from finish();
rollback;
