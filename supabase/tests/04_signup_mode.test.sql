-- Signup modes: public.app_settings, get_signup_mode() and the before_user_created auth hook.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(18);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'used@example.test');
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog');
insert into public.pet_invites (pet_id, token, created_by, created_at, expires_at, accepted_by, accepted_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('a', 64), '11111111-1111-1111-1111-111111111111',
   now(), now() + interval '7 days', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('b', 64), '11111111-1111-1111-1111-111111111111',
   now(), now() + interval '7 days', '22222222-2222-2222-2222-222222222222', now()),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('c', 64), '11111111-1111-1111-1111-111111111111',
   now() - interval '8 days', now() - interval '1 day', null, null);

-- Builds a before_user_created event with the given user metadata.
create function pg_temp.signup_event(meta jsonb) returns jsonb language sql as $$
  select jsonb_build_object(
    'metadata', jsonb_build_object('name', 'before-user-created'),
    'user', jsonb_build_object('email', 'new@example.test', 'user_metadata', meta)
  )
$$;
grant execute on function pg_temp.signup_event(jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------
select is((select count(*)::int from public.app_settings), 1, 'app_settings has exactly one row');
select ok((select signup_mode from public.app_settings) in ('open', 'invite_only'), 'signup mode has a valid value');
-- Pin the mode for the rest of this file (new installs default to invite_only; see 08).
update public.app_settings set signup_mode = 'open';
select throws_ok($$insert into public.app_settings (id) values (false)$$, '23514', null,
  'app_settings cannot hold a second row');

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
set local role anon;
select is(public.get_signup_mode(), 'open', 'anon can read the signup mode');
select throws_ok($$select public.hook_before_user_created(pg_temp.signup_event('{}'))$$, '42501', null,
  'anon cannot execute the hook');
select throws_ok($$select 1 from public.app_settings$$, '42501', null,
  'anon cannot read app_settings directly');
reset role;

set local role authenticated;
select is(public.get_signup_mode(), 'open', 'authenticated can read the signup mode');
select throws_ok($$select public.hook_before_user_created(pg_temp.signup_event('{}'))$$, '42501', null,
  'authenticated cannot execute the hook');
reset role;

-- Supabase Auth runs the hook as supabase_auth_admin; the test role cannot switch to it, so
-- check its grants here (the end-to-end signup check exercises the real call).
select ok(has_function_privilege('supabase_auth_admin', 'public.hook_before_user_created(jsonb)', 'execute'),
  'supabase_auth_admin can execute the hook');
select ok(has_table_privilege('supabase_auth_admin', 'public.app_settings', 'select'),
  'supabase_auth_admin can read app_settings');
select ok(has_column_privilege('supabase_auth_admin', 'public.pet_invites', 'token', 'select'),
  'supabase_auth_admin can read invite tokens');

-- ---------------------------------------------------------------------------
-- Hook behavior
-- ---------------------------------------------------------------------------
select is(public.hook_before_user_created(pg_temp.signup_event('{}')), '{}'::jsonb,
  'open mode allows signup without a token');

update public.app_settings set signup_mode = 'invite_only';

select is(public.hook_before_user_created(pg_temp.signup_event('{}')),
  '{"error": {"http_code": 403, "message": "signup_requires_invite"}}'::jsonb,
  'invite_only rejects signup without a token');
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('a', 64)))),
  '{}'::jsonb, 'invite_only allows signup with a valid token');
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('b', 64)))),
  '{"error": {"http_code": 403, "message": "signup_requires_invite"}}'::jsonb,
  'invite_only rejects an accepted invite');
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('c', 64)))),
  '{"error": {"http_code": 403, "message": "signup_requires_invite"}}'::jsonb,
  'invite_only rejects an expired invite');
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('d', 64)))),
  '{"error": {"http_code": 403, "message": "signup_requires_invite"}}'::jsonb,
  'invite_only rejects an unknown token');
select is(public.get_signup_mode(), 'invite_only', 'get_signup_mode reflects the change');

select * from finish();
rollback;
