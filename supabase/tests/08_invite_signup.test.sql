-- Invite tokens consumed at signup and the invite-only bootstrap (0009_access_and_integrity.sql),
-- and their retry after a failed signup (0019_invite_signup_retry.sql).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(23);

create function pg_temp.signup_event(meta jsonb) returns jsonb language sql as $$
  select jsonb_build_object(
    'metadata', jsonb_build_object('name', 'before-user-created'),
    'user', jsonb_build_object('id', '99999999-9999-9999-9999-999999999999',
                               'email', 'new@example.test', 'user_metadata', meta)
  )
$$;
create function pg_temp.rejected() returns jsonb language sql as $$
  select '{"error": {"http_code": 403, "message": "signup_requires_invite"}}'::jsonb
$$;

-- ---------------------------------------------------------------------------
-- Defaults and privileges
-- ---------------------------------------------------------------------------
select col_default_is('public', 'app_settings', 'signup_mode', 'invite_only'::text,
  'new installs default to invite_only');
select has_table('public', 'pet_invite_signups', 'pet_invite_signups exists');
select ok(has_table_privilege('supabase_auth_admin', 'public.pet_invite_signups', 'insert'),
  'supabase_auth_admin can record consumed tokens');
select ok(not has_table_privilege('authenticated', 'public.pet_invite_signups', 'select'),
  'authenticated cannot read consumed tokens');
select ok(not has_table_privilege('anon', 'public.pet_invite_signups', 'select'),
  'anon cannot read consumed tokens');
select is((select provolatile::text from pg_proc where oid = 'public.hook_before_user_created(jsonb)'::regprocedure),
  'v', 'the hook is volatile (it writes)');

-- ---------------------------------------------------------------------------
-- Bootstrap: with no accounts at all, invite_only still lets the first admin sign up
-- (deleted inside this rolled-back transaction only).
-- ---------------------------------------------------------------------------
delete from auth.users;
update public.app_settings set signup_mode = 'invite_only';
select is(public.hook_before_user_created(pg_temp.signup_event('{}')), '{}'::jsonb,
  'invite_only allows the first signup without a token');
select is(public.get_signup_mode(), 'open', 'get_signup_mode reports open while there are no accounts');

insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'owner@example.test');
select is(public.hook_before_user_created(pg_temp.signup_event('{}')), pg_temp.rejected(),
  'once an account exists, invite_only requires a token');
select is(public.get_signup_mode(), 'invite_only', 'get_signup_mode reports invite_only once an account exists');

-- ---------------------------------------------------------------------------
-- Tokens are consumed by the hook, independent of user metadata
-- ---------------------------------------------------------------------------
insert into public.pets (id, name, species) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog');
insert into public.pet_invites (pet_id, token, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('7', 64), '11111111-1111-1111-1111-111111111111');

select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('7', 64)))),
  '{}'::jsonb, 'a valid token allows one signup');
select results_eq($$select token, user_id from public.pet_invite_signups where token = repeat('7', 64)$$,
  $$values (repeat('7', 64), '99999999-9999-9999-9999-999999999999'::uuid)$$,
  'the hook records the consumed token and the pending user id');
-- No auth.users row carries the token (as after editing user metadata): still rejected.
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('7', 64)))),
  pg_temp.rejected(), 'a consumed token cannot sign up a second account');

-- The signup can fail after the hook (e.g. the email could not be sent): the link works again
-- after a minute, unless an account came out of it.
update public.pet_invite_signups set created_at = now() - interval '59 seconds' where token = repeat('7', 64);
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('7', 64)))),
  pg_temp.rejected(), 'a signup holds its token for a minute');
update public.pet_invite_signups set created_at = now() - interval '61 seconds' where token = repeat('7', 64);
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('7', 64)))),
  '{}'::jsonb, 'after a minute without an account, the token can be used again');
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('7', 64)))),
  pg_temp.rejected(), 'the retry holds the token again');

insert into auth.users (id, email) values ('99999999-9999-9999-9999-999999999999', 'new@example.test');
update public.pet_invite_signups set created_at = now() - interval '1 day' where token = repeat('7', 64);
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('7', 64)))),
  pg_temp.rejected(), 'once its account exists, the token stays consumed');
update public.pet_invite_signups set user_id = null where token = repeat('7', 64);
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('7', 64)))),
  pg_temp.rejected(), 'a token recorded without a user id stays consumed');

select ok(has_column_privilege('supabase_auth_admin', 'public.pet_invite_signups', 'user_id', 'update')
  and has_column_privilege('supabase_auth_admin', 'public.pet_invite_signups', 'created_at', 'update'),
  'Supabase Auth can record a retry');
select ok(not has_column_privilege('supabase_auth_admin', 'public.pet_invite_signups', 'token', 'update'),
  'Supabase Auth cannot move a record to another token');
-- The test role cannot switch to supabase_auth_admin, so check the policies that let it through RLS.
select set_eq(
  $$ select cmd from pg_policies where schemaname = 'public' and tablename = 'pet_invite_signups'
     and roles = '{supabase_auth_admin}' $$,
  array['SELECT', 'INSERT', 'UPDATE'],
  'row level security lets Supabase Auth read, record and retry');

update public.app_settings set signup_mode = 'open';
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('7', 64)))),
  '{}'::jsonb, 'open mode does not need or consume tokens');
select results_eq($$select count(*)::int from public.pet_invite_signups where token = repeat('7', 64)$$, $$values (1)$$,
  'open mode records nothing');

select * from finish();
rollback;
