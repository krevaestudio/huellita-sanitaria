-- Invite-only hardening: one account per invite token, fail closed without the settings row,
-- and the settings row cannot be deleted.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(11);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.test');
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog');
insert into public.pet_invites (pet_id, token, created_by, created_at, expires_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('e', 64), '11111111-1111-1111-1111-111111111111',
   now(), now() + interval '7 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('f', 64), '11111111-1111-1111-1111-111111111111',
   now(), now() + interval '7 days');

create function pg_temp.signup_event(meta jsonb) returns jsonb language sql as $$
  select jsonb_build_object(
    'metadata', jsonb_build_object('name', 'before-user-created'),
    'user', jsonb_build_object('email', 'new@example.test', 'user_metadata', meta)
  )
$$;

create function pg_temp.rejected() returns jsonb language sql as $$
  select '{"error": {"http_code": 403, "message": "signup_requires_invite"}}'::jsonb
$$;

-- ---------------------------------------------------------------------------
-- One account per invite token
-- ---------------------------------------------------------------------------
update public.app_settings set signup_mode = 'invite_only';

select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('e', 64)))),
  '{}'::jsonb, 'first signup with a valid token is allowed');

-- The first signup created an account that carries the token in its metadata.
insert into auth.users (id, email, raw_user_meta_data) values
  ('33333333-3333-3333-3333-333333333333', 'first@example.test',
   jsonb_build_object('invite_token', repeat('e', 64)));

select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('e', 64)))),
  pg_temp.rejected(), 'second signup with the same token is rejected');
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('f', 64)))),
  '{}'::jsonb, 'a different valid token still works');

update public.app_settings set signup_mode = 'open';
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('e', 64)))),
  '{}'::jsonb, 'open mode ignores token reuse');

select ok(has_table_privilege('supabase_auth_admin', 'auth.users', 'select'),
  'supabase_auth_admin can read auth.users (it owns the table)');

-- ---------------------------------------------------------------------------
-- The settings row cannot be removed
-- ---------------------------------------------------------------------------
select throws_ok($$delete from public.app_settings$$, 'P0001', 'app_settings row cannot be deleted',
  'deleting the settings row is blocked');
select throws_ok($$truncate public.app_settings$$, 'P0001', 'app_settings row cannot be deleted',
  'truncating the settings table is blocked');
select is((select count(*)::int from public.app_settings), 1, 'settings row is still there');

-- ---------------------------------------------------------------------------
-- Missing settings row fails closed
-- ---------------------------------------------------------------------------
-- The guard triggers block the delete, so disable them inside this transaction (rolled back
-- at the end) to simulate a row lost some other way.
alter table public.app_settings disable trigger user;
delete from public.app_settings;

select is(public.get_signup_mode(), 'invite_only', 'get_signup_mode falls back to invite_only');
select is(public.hook_before_user_created(pg_temp.signup_event('{}')),
  pg_temp.rejected(), 'hook rejects signup without a token when the row is missing');
-- 'f' was consumed above (0009 records tokens at signup): use a fresh invite.
insert into public.pet_invites (pet_id, token, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('9', 64), '11111111-1111-1111-1111-111111111111');
select is(public.hook_before_user_created(pg_temp.signup_event(jsonb_build_object('invite_token', repeat('9', 64)))),
  '{}'::jsonb, 'hook still accepts a valid token when the row is missing');

select * from finish();
rollback;
