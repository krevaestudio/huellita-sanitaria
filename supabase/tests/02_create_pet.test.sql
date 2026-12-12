-- create_pet RPC and pet field rules (species, name/breed/notes limits, sex trigger).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(22);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test');

-- ---------------------------------------------------------------------------
-- Anon cannot call it
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.create_pet('Luna', 'dog')$$, '42501', null, 'anon cannot call create_pet');

-- An authenticated role without a user id (no sub claim) is rejected by the function itself.
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select public.create_pet('Luna', 'dog')$$, '28000', 'not_authenticated',
  'create_pet requires a user id');

-- ---------------------------------------------------------------------------
-- User A creates a pet: pet + membership in one call
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select isnt(public.create_pet('  Luna  ', 'dog', '  ', 'female', '2020-05-01', 12.5, null), null,
  'create_pet returns the new pet id');
select results_eq($$select name, species, breed, sex from public.pets$$,
  $$values ('Luna'::text, 'dog'::text, null::text, 'female'::text)$$,
  'the pet is stored trimmed, blank breed becomes null, and is visible to its creator');
select results_eq(
  $$select user_id from public.pet_members$$,
  $$values ('11111111-1111-1111-1111-111111111111'::uuid)$$,
  'the creator is a member of the new pet');

-- Validation errors
select throws_ok($$select public.create_pet('Rex', 'dragon')$$, '22023', 'invalid_species',
  'unknown species is rejected');
select throws_ok($$select public.create_pet('Rex', null)$$, '22023', 'invalid_species',
  'null species is rejected');
select throws_ok($$select public.create_pet('   ', 'dog')$$, '22023', 'pet_name_required',
  'blank name is rejected');
select throws_ok($$select public.create_pet(null, 'dog')$$, '22023', 'pet_name_required',
  'null name is rejected');
select throws_ok($$select public.create_pet(repeat('x', 201), 'dog')$$, '23514', null,
  'name longer than 200 characters is rejected');
select lives_ok($$select public.create_pet(repeat('x', 200), 'cat')$$,
  'name of exactly 200 characters is accepted');
select throws_ok($$select public.create_pet('Rex', 'dog', repeat('x', 101))$$, '23514', null,
  'breed longer than 100 characters is rejected');
select throws_ok($$select public.create_pet('Rex', 'dog', null, null, null, null, repeat('x', 2001))$$,
  '23514', null, 'notes longer than 2000 characters is rejected');
select throws_ok($$select public.create_pet('Rex', 'dog', null, 'robot')$$, '23514', 'invalid_sex',
  'unknown sex is rejected on insert');
select lives_ok($$select public.create_pet('Rex', 'dog', null, 'male')$$, 'sex male is accepted');

-- Direct updates through RLS are held to the same rules.
select throws_ok(
  $$update public.pets set sex = 'robot' where name = 'Luna'$$, '23514', 'invalid_sex',
  'changing sex to an unknown value is rejected');
select throws_ok(
  $$update public.pets set name = '' where name = 'Luna'$$, '23514', null,
  'updating the name to blank is rejected');

-- ---------------------------------------------------------------------------
-- Legacy free-text sex (stored before the form existed) survives unrelated updates
-- ---------------------------------------------------------------------------
reset role;
alter table public.pets disable trigger pets_check_sex;
update public.pets set sex = 'Hembra castrada' where name = 'Luna';
alter table public.pets enable trigger pets_check_sex;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select lives_ok($$update public.pets set weight_kg = 13 where name = 'Luna'$$,
  'an unrelated update keeps working on a pet with a legacy sex value');
select lives_ok($$update public.pets set sex = sex, notes = 'checked' where name = 'Luna'$$,
  'rewriting the same legacy sex value is allowed');
select results_eq($$select sex, weight_kg from public.pets where name = 'Luna'$$,
  $$values ('Hembra castrada'::text, 13::numeric(5, 2))$$, 'the legacy sex value is preserved');
select lives_ok($$update public.pets set sex = 'female' where name = 'Luna'$$,
  'a legacy sex value can be replaced by a valid one');
select throws_ok($$update public.pets set sex = 'Hembra castrada' where name = 'Luna'$$,
  '23514', 'invalid_sex', 'a legacy value cannot be written back once replaced');

select * from finish();
rollback;
