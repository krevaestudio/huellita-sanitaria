-- Member labels (0013_member_labels.sql): the owner tells caregivers apart by display name or,
-- without one, by account email; caregivers never see other members' emails.
-- O = owner, C = caregiver, D = second caregiver, X = outsider.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(8);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'caregiver@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'outsider@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'second@example.test');
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog');
insert into public.pet_members (pet_id, user_id, role, display_name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'caregiver', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'caregiver', 'Sofi');

-- Anon cannot call it.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  '42501', null, 'anon cannot list members');

-- Owner O: every member, labelled by display name or email, in join order.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select results_eq(
  $$select user_id::text, role, label from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
    order by user_id$$,
  $$values ('11111111-1111-1111-1111-111111111111', 'owner', 'owner@example.test'),
           ('22222222-2222-2222-2222-222222222222', 'caregiver', 'caregiver@example.test'),
           ('44444444-4444-4444-4444-444444444444', 'caregiver', 'Sofi')$$,
  'the owner sees a distinct label for each member');

-- Caregiver C: display names only, no emails of others; their own email is fine.
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select results_eq(
  $$select user_id::text, label from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
    order by user_id$$,
  $$values ('11111111-1111-1111-1111-111111111111', null::text),
           ('22222222-2222-2222-2222-222222222222', 'caregiver@example.test'),
           ('44444444-4444-4444-4444-444444444444', 'Sofi')$$,
  'a caregiver sees display names and their own email, never other emails');
select is(
  (select count(*)::int from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') where label like '%owner@%'),
  0, 'a caregiver never gets the owner email');

-- Outsider X: nothing, not even the member count.
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.list_pet_members('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
  0, 'an outsider gets no rows');

-- Existing behavior kept: members still cannot rename themselves or others through the table.
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
update public.pet_members set display_name = 'X'
 where pet_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is(
  (select count(*)::int from public.pet_members where display_name = 'X'),
  0, 'pet_members stays read-only for members');

-- Function hygiene.
reset role;
select is(
  (select prosecdef from pg_proc where oid = 'public.list_pet_members(uuid)'::regprocedure),
  true, 'list_pet_members is security definer');
select ok(
  (select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.list_pet_members(uuid)'::regprocedure),
  'list_pet_members pins an empty search_path');

select * from finish();
rollback;
