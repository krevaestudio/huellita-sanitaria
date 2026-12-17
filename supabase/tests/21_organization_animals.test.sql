-- Shelter fields of organization animals (0021_organization_animals.sql): status, intake date, microchip.
-- V = volunteer of the organization, O = outsider with a personal pet.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(16);

insert into auth.users (id, email) values
  ('33333333-3333-3333-3333-333333333333', 'volunteer@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@example.test');
insert into public.organizations (id, name, status) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Refugio Patitas', 'approved');
insert into public.organization_members (organization_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'volunteer');

select is((select count(*)::int from pg_proc where proname = 'create_org_pet' and pronamespace = 'public'::regnamespace), 1,
  'there is a single create_org_pet');
select ok(not has_function_privilege('anon',
  'public.create_org_pet(uuid, text, text, text, text, date, numeric, text, text, date, text)', 'execute'),
  'anon cannot add animals');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

-- Adding
select lives_ok($$select set_config('test.luna', public.create_org_pet('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Luna', 'cat',
  p_shelter_status => 'foster', p_intake_date => '2026-03-12', p_microchip => '985112000123456')::text, true)$$,
  'a volunteer adds an animal with its shelter fields');
select results_eq($$select shelter_status, intake_date, microchip from public.pets where id = current_setting('test.luna')::uuid$$,
  $$values ('foster', date '2026-03-12', '985112000123456')$$, 'the fields are stored');
select lives_ok($$select set_config('test.toby', public.create_org_pet('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Toby', 'dog')::text, true)$$,
  'the shelter fields are optional');
select results_eq($$select shelter_status, intake_date, microchip from public.pets where id = current_setting('test.toby')::uuid$$,
  $$values ('available', null::date, null::text)$$, 'an animal starts as available');

-- Editing
select lives_ok($$update public.pets set shelter_status = 'adopted', intake_date = '2026-01-02', microchip = '0A1B2C3D4E'
  where id = current_setting('test.toby')::uuid$$, 'a volunteer updates them');
select results_eq($$select shelter_status, intake_date, microchip from public.pets where id = current_setting('test.toby')::uuid$$,
  $$values ('adopted', date '2026-01-02', '0A1B2C3D4E')$$, 'the changes are stored');
select throws_ok($$update public.pets set shelter_status = 'sold' where id = current_setting('test.toby')::uuid$$,
  '23514', null, 'only the known statuses are valid');
select throws_ok($$update public.pets set shelter_status = null where id = current_setting('test.toby')::uuid$$,
  '23514', null, 'an organization animal always has a status');
select throws_ok($$update public.pets set microchip = '985 112 000' where id = current_setting('test.toby')::uuid$$,
  '23514', null, 'the microchip is stored without separators');

-- Personal pets
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select set_config('test.own', public.create_pet('Propia', 'dog')::text, true);
select is((select shelter_status from public.pets where id = current_setting('test.own')::uuid), null,
  'a personal pet has no shelter status');
select throws_ok($$update public.pets set shelter_status = 'available' where id = current_setting('test.own')::uuid$$,
  '23514', null, 'nor can it get one');
select throws_ok($$update public.pets set intake_date = '2026-01-02' where id = current_setting('test.own')::uuid$$,
  '23514', null, 'nor an intake date');
select lives_ok($$update public.pets set microchip = '985112000999999' where id = current_setting('test.own')::uuid$$,
  'a personal pet can have a microchip');
select is_empty($$update public.pets set shelter_status = 'available' where id = current_setting('test.luna')::uuid returning 1$$,
  'an outsider cannot change an organization animal');

select * from finish();
rollback;
