-- Platform admins (0014_platform_admins.sql): the operator of a hosted instance grants the role
-- with SQL; clients can neither read nor change the list, only ask is_platform_admin().
-- A = admin, U = ordinary user, M = admin with a verified second factor.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(9);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'admin@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'user@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'mfa-admin@example.test');
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 'phone', 'totp',
   'verified', now(), now());
insert into public.platform_admins (user_id) values
  ('11111111-1111-1111-1111-111111111111'),
  ('33333333-3333-3333-3333-333333333333');

-- Anon cannot call it.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.is_platform_admin()$$, '42501', null, 'anon cannot call is_platform_admin');

-- Admin A.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select ok(public.is_platform_admin(), 'an admin is a platform admin');
select throws_ok($$select count(*) from public.platform_admins$$, '42501', null,
  'even an admin cannot read the list directly');

-- Ordinary user U.
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select ok(not public.is_platform_admin(), 'an ordinary user is not a platform admin');
select throws_ok($$insert into public.platform_admins (user_id) values ('22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'a user cannot make themselves an admin');
select throws_ok($$delete from public.platform_admins$$, '42501', null, 'a user cannot remove admins');

-- Admin M with a second factor: only from an aal2 session.
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal1"}', true);
select ok(not public.is_platform_admin(), 'aal1: an admin with a second factor is not an admin yet');
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal2"}', true);
select ok(public.is_platform_admin(), 'aal2: an admin with a second factor is an admin');

-- Deleting the account removes the role.
reset role;
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select is((select count(*)::int from public.platform_admins
  where user_id = '11111111-1111-1111-1111-111111111111'), 0, 'deleting the account removes the role');

select * from finish();
rollback;
