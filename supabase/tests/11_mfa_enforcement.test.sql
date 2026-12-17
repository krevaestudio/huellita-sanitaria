-- Second factor enforcement (0012_mfa_enforcement.sql): a user with a verified TOTP factor reaches
-- pet data only from an aal2 session. Users without a verified factor are not affected.
-- M = owner of pet A with a verified factor, P = owner of pet B without factors,
-- C = caregiver of pet A with only an unverified factor.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(22);

-- It runs once per row in every pet policy: plpgsql keeps its plan, a nested sql function does not.
select is((select l.lanname::text from pg_proc p join pg_language l on l.oid = p.prolang
           where p.oid = 'public.mfa_satisfied()'::regprocedure), 'plpgsql',
  'the second factor check keeps its plan between rows');

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'mfa@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'plain@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'pending@example.test');
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at) values
  ('f1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'phone', 'totp', 'verified', now(), now()),
  ('f3333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333', 'phone', 'totp', 'unverified', now(), now());
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Pet B', 'cat');
insert into public.pet_members (pet_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'caregiver'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');
insert into public.documents (id, pet_id, title, storage_path, mime_type) values
  ('a0000000-0000-0000-0000-00000000000d', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Blood test',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/blood.pdf', 'application/pdf');
insert into storage.objects (bucket_id, name, metadata) values
  ('documents', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/blood.pdf', '{"mimetype":"application/pdf"}');

select has_function('public', 'mfa_satisfied', 'mfa_satisfied exists');
select ok(not has_function_privilege('anon', 'public.require_mfa()', 'execute'), 'anon cannot call require_mfa');

set local role authenticated;

-- ---------------------------------------------------------------------------
-- M at aal1: password only
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);

select ok(not public.mfa_satisfied(), 'aal1 with a verified factor does not satisfy MFA');
select is((select count(*)::int from public.pets), 0, 'aal1: pets are hidden');
select is((select count(*)::int from public.documents), 0, 'aal1: documents are hidden');
select is((select count(*)::int from storage.objects where bucket_id = 'documents'), 0, 'aal1: files are hidden');
select is((select count(*)::int from public.pet_members), 0, 'aal1: members are hidden');
select throws_ok($$select public.create_pet('X', 'dog', null, null, null, null, null)$$,
  'mfa_required', 'aal1: create_pet is refused');
select throws_ok($$select public.create_pet_invite('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'mfa_required', 'aal1: create_pet_invite is refused');
select throws_ok($$select public.leave_pet('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  'mfa_required', 'aal1: leave_pet is refused');
select throws_ok($$select public.remove_pet_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333')$$,
  'mfa_required', 'aal1: remove_pet_member is refused');
select throws_ok($$select public.transfer_pet_ownership('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333')$$,
  'mfa_required', 'aal1: transfer_pet_ownership is refused');
select throws_ok($$select public.revoke_pet_invite('a0000000-0000-0000-0000-0000000000aa')$$,
  'mfa_required', 'aal1: revoke_pet_invite is refused');
select throws_ok($$select public.accept_pet_invite('no-such-token')$$,
  'mfa_required', 'aal1: accept_pet_invite is refused');
update public.documents set title = 'Changed' where id = 'a0000000-0000-0000-0000-00000000000d';

-- ---------------------------------------------------------------------------
-- M at aal2: password and code
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);

select ok(public.mfa_satisfied(), 'aal2 satisfies MFA');
select is((select title from public.documents), 'Blood test', 'the aal1 update changed nothing');
select is((select count(*)::int from public.pets), 1, 'aal2: the pet is visible');
select is((select count(*)::int from storage.objects where bucket_id = 'documents'), 1, 'aal2: the file is visible');

-- ---------------------------------------------------------------------------
-- Users without a verified factor are not affected
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal1"}', true);
select is((select count(*)::int from public.pets), 1, 'no factor: aal1 still sees its pet');
select isnt(public.create_pet('Y', 'cat', null, null, null, null, null), null, 'no factor: create_pet works at aal1');

select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal1"}', true);
select is((select count(*)::int from public.documents), 1, 'an unverified factor does not require aal2');

select * from finish();
rollback;
