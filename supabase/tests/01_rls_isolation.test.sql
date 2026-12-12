-- RLS isolation: a user only sees and changes data of the pets they belong to; anon sees nothing.
-- Users are simulated with `set local role` + `request.jwt.claims` (what PostgREST does).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(36);

-- ---------------------------------------------------------------------------
-- Fixtures (as postgres): user A owns pet A, user B owns pet B.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test');

insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Pet B', 'cat');
insert into public.pet_members (pet_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

insert into public.documents (id, pet_id, title, storage_path) values
  ('a0000000-0000-0000-0000-00000000000d', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Doc A',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/doc-a.pdf');
insert into public.medications (id, pet_id, name) values
  ('a0000000-0000-0000-0000-00000000000e', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Med A');
insert into public.lab_results (id, pet_id, sampled_on, analyte, value_numeric) values
  ('a0000000-0000-0000-0000-00000000000f', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-01', 'ALT', 42);
insert into public.pet_invites (pet_id, token, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'token-pet-a', '11111111-1111-1111-1111-111111111111');
insert into storage.objects (bucket_id, name) values
  ('documents', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/doc-a.pdf');

-- ---------------------------------------------------------------------------
-- User B
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select results_eq($$select name from public.pets$$, $$values ('Pet B')$$,
  'B sees only their own pet');
select is_empty($$select 1 from public.pets where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'B cannot select pet A');
select is_empty($$select 1 from public.documents$$, 'B cannot select pet A documents');
select is_empty($$select 1 from public.medications$$, 'B cannot select pet A medications');
select is_empty($$select 1 from public.lab_results$$, 'B cannot select pet A lab results');
select is_empty($$select 1 from public.pet_members where pet_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'B cannot select pet A memberships');
select is_empty($$select 1 from public.pet_invites$$, 'B cannot select pet A invites');
select is_empty($$select 1 from storage.objects where bucket_id = 'documents'$$,
  'B cannot read storage objects under pet A folder');

-- Updates and deletes silently match no rows under RLS.
select is_empty($$update public.pets set name = 'hacked' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1$$,
  'B cannot update pet A');
select is_empty($$update public.documents set title = 'hacked' returning 1$$, 'B cannot update pet A documents');
select is_empty($$update public.medications set name = 'hacked' returning 1$$, 'B cannot update pet A medications');
select is_empty($$update public.lab_results set analyte = 'hacked' returning 1$$, 'B cannot update pet A lab results');
select is_empty($$update public.pet_members set display_name = 'hacked' returning 1$$,
  'B cannot update memberships');
select is_empty($$update public.pet_invites set accepted_at = now() returning 1$$, 'B cannot update pet A invites');
select is_empty($$delete from public.documents returning 1$$, 'B cannot delete pet A documents');
select is_empty($$delete from public.pets where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1$$,
  'B cannot delete pet A');

-- Inserts into pet A are rejected by the policies' with check.
select throws_ok(
  $$insert into public.documents (pet_id, title, storage_path)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/x.pdf')$$,
  '42501', null, 'B cannot insert documents into pet A');
select throws_ok(
  $$insert into public.lab_results (pet_id, sampled_on, analyte, value_numeric)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-01', 'ALT', 1)$$,
  '42501', null, 'B cannot insert lab results into pet A');
select throws_ok(
  $$insert into public.pet_members (pet_id, user_id)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'B cannot add themselves to pet A');
select throws_ok(
  $$insert into public.pets (name, species) values ('Direct', 'dog')$$,
  '42501', null, 'pets cannot be inserted directly (only through create_pet)');
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('documents', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/evil.pdf')$$,
  '42501', null, 'B cannot upload into pet A folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('documents', 'not-a-uuid/evil.pdf')$$,
  '42501', null, 'a malformed folder is denied, not an error');

-- ---------------------------------------------------------------------------
-- User A: sees their own data (the fixtures are visible to the right member)
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select results_eq($$select name from public.pets$$, $$values ('Pet A')$$, 'A sees pet A');
select results_eq($$select count(*)::int from public.documents$$, $$values (1)$$, 'A sees pet A documents');
select results_eq($$select count(*)::int from public.medications$$, $$values (1)$$, 'A sees pet A medications');
select results_eq($$select count(*)::int from public.lab_results$$, $$values (1)$$, 'A sees pet A lab results');
select results_eq($$select count(*)::int from public.pet_invites$$, $$values (1)$$, 'A sees pet A invites');
select results_eq($$select count(*)::int from storage.objects where bucket_id = 'documents'$$, $$values (1)$$,
  'A reads storage objects under pet A folder');

-- ---------------------------------------------------------------------------
-- Anon sees nothing
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is_empty($$select 1 from public.pets$$, 'anon sees no pets');
select is_empty($$select 1 from public.pet_members$$, 'anon sees no memberships');
select is_empty($$select 1 from public.documents$$, 'anon sees no documents');
select is_empty($$select 1 from public.medications$$, 'anon sees no medications');
select is_empty($$select 1 from public.lab_results$$, 'anon sees no lab results');
select is_empty($$select 1 from public.pet_invites$$, 'anon sees no invites');
select is_empty($$select 1 from storage.objects$$, 'anon sees no storage objects');

-- ---------------------------------------------------------------------------
-- Nothing above changed pet A (checked as postgres, bypassing RLS)
-- ---------------------------------------------------------------------------
reset role;
select results_eq($$select name from public.pets where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  $$values ('Pet A')$$, 'pet A is unchanged after the attempts by B');

select * from finish();
rollback;
