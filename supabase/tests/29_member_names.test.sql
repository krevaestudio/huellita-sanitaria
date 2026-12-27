-- Account names (0029_member_names.sql): each person sets their own; the people of a pet see each
-- other's names, and only the owner sees the others' emails.
-- O = owner, C = caregiver with a name, D = caregiver without one, X = outsider.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(22);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'caregiver@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'outsider@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'second@example.test');
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog');
-- The owner joined last (as after a transfer): the list still starts with them.
insert into public.pet_members (pet_id, user_id, role, display_name, created_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner', null, '2026-01-03'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'caregiver', 'Old label', '2026-01-01'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'caregiver', null, '2026-01-02');

-- Anon: nothing.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.set_my_name('X')$$, '42501', null, 'anon cannot set a name');
select throws_ok($$select public.get_my_name()$$, '42501', null, 'anon cannot read a name');
select throws_ok($$select * from public.account_names$$, '42501', null, 'anon cannot read the table');
select throws_ok($$select * from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  '42501', null, 'anon cannot list members');

-- Owner O: no name yet, then sets and changes it.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is(public.get_my_name(), null, 'an account starts without a name');
select lives_ok($$select public.set_my_name('  Andy  ')$$, 'a user sets their name');
select is(public.get_my_name(), 'Andy', 'the name is trimmed');
select lives_ok($$select public.set_my_name('Andrés')$$, 'a user changes their name');
select is(public.get_my_name(), 'Andrés', 'the new name replaces the old one');
select throws_ok($$select public.set_my_name('   ')$$, 'P0001', 'invalid_name', 'a blank name is rejected');
select throws_ok($$select public.set_my_name(null)$$, 'P0001', 'invalid_name', 'a null name is rejected');
select throws_ok($$select public.set_my_name(repeat('a', 61))$$, 'P0001', 'invalid_name', 'a long name is rejected');
select throws_ok($$select public.set_my_name(E'a\nb')$$, 'P0001', 'invalid_name', 'control characters are rejected');
select throws_ok($$select * from public.account_names$$, '42501', null, 'users cannot read the table');
select throws_ok($$insert into public.account_names (user_id, name)
  values ('33333333-3333-3333-3333-333333333333', 'X')$$, '42501', null, 'users cannot write the table');

-- Caregiver C.
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is(public.get_my_name(), null, 'nobody gets the name of another account');
select public.set_my_name('Pruebita');
select results_eq(
  $$select role, name, email, label from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  $$values ('owner', 'Andrés', null::text, 'Andrés'),
           ('caregiver', 'Pruebita', 'caregiver@example.test', 'Pruebita'),
           ('caregiver', null, null, null)$$,
  'a caregiver sees names, owner first, and only their own email');

-- Owner again: every email, next to the name.
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select results_eq(
  $$select role, name, email, label from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  $$values ('owner', 'Andrés', 'owner@example.test', 'Andrés'),
           ('caregiver', 'Pruebita', 'caregiver@example.test', 'Pruebita'),
           ('caregiver', null, 'second@example.test', 'second@example.test')$$,
  'the owner sees names and emails; label keeps working for the previous app version');

-- Outsider X.
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select is((select count(*)::int from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
  0, 'an outsider gets no rows');

-- A pending second factor blocks it, like every other personal data.
reset role;
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
values (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'totp', 'verified', now(), now());
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select public.set_my_name('Hacker')$$, '42501', 'mfa_required', 'a pending second factor cannot set the name');
select throws_ok($$select public.get_my_name()$$, '42501', 'mfa_required', 'a pending second factor cannot read the name');

-- Deleting the account deletes the name.
reset role;
delete from auth.users where id = '22222222-2222-2222-2222-222222222222';
select is((select count(*)::int from public.account_names where user_id = '22222222-2222-2222-2222-222222222222'),
  0, 'the name goes with the account');

select * from finish();
rollback;
