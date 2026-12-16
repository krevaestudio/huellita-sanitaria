-- Public donor list (0015_donations.sql): anyone, signed in or not, reads it; only platform
-- admins add, change or remove entries. A = admin, U = ordinary user.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(15);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'admin@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'user@example.test');
insert into public.platform_admins (user_id) values ('11111111-1111-1111-1111-111111111111');
insert into public.donations (id, donor_name, amount, currency, donated_on) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Ana', 5000, 'ARS', '2026-12-01'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', null, 10, 'USD', '2026-12-02');

-- Anon reads the list but cannot write.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.donations
  where id in ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')), 2, 'anon reads the donor list');
select throws_ok($$select created_by from public.donations$$, '42501', null,
  'anon cannot see who entered a donation');
select throws_ok($$insert into public.donations (amount, currency, donated_on) values (1, 'ARS', '2026-12-03')$$,
  '42501', null, 'anon cannot add a donation');

-- Ordinary user U: reads, cannot write.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.donations
  where id in ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')), 2, 'a user reads the donor list');
select throws_ok($$insert into public.donations (amount, currency, donated_on) values (1, 'ARS', '2026-12-03')$$,
  '42501', null, 'a user cannot add a donation');
update public.donations set amount = 1 where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
delete from public.donations where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
select is((select amount from public.donations where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'), 5000::numeric,
  'a user can neither change nor remove a donation');

-- Admin A: adds, changes and removes.
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok($$insert into public.donations (donor_name, amount, currency, donated_on)
  values ('Beto', 2500, 'ARS', '2026-12-03')$$, 'an admin adds a donation');
reset role;
select is((select created_by::text from public.donations where donor_name = 'Beto'),
  '11111111-1111-1111-1111-111111111111', 'created_by is the admin who added it');
set local role authenticated;
update public.donations set amount = 6000 where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
select is((select amount from public.donations where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'), 6000::numeric,
  'an admin changes a donation');
select throws_ok($$update public.donations set created_by = '22222222-2222-2222-2222-222222222222'
  where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'$$, '42501', null, 'not even an admin can rewrite created_by');
select throws_ok($$update public.donations set created_at = '2000-01-01'
  where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'$$, '42501', null, 'not even an admin can backdate created_at');
delete from public.donations where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
select is((select count(*)::int from public.donations where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'), 0,
  'an admin removes a donation');

-- Integrity checks.
select throws_ok($$insert into public.donations (amount, currency, donated_on) values (0, 'ARS', '2026-12-03')$$,
  '23514', null, 'the amount must be positive');
select throws_ok($$insert into public.donations (amount, currency, donated_on) values (1, 'pesos', '2026-12-03')$$,
  '23514', null, 'the currency is a three-letter code');
select throws_ok($$insert into public.donations (donor_name, amount, currency, donated_on) values ('   ', 1, 'ARS', '2026-12-03')$$,
  '23514', null, 'a blank name is not stored (use null for anonymous)');

select * from finish();
rollback;
