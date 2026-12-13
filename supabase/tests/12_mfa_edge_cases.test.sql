-- Second factor edge cases (0012_mfa_enforcement.sql), from the independent verification:
-- grants, missing or unexpected aal claims, non-TOTP factors, direct writes at aal1, and users
-- without factors (including a new user accepting an invite) behaving as before.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(22);
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'mfa@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'plain@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'mfa2@example.test');
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at) values
  ('f1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'phone', 'totp', 'verified', now(), now()),
  ('f4444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', 'phone', 'phone', 'verified', now(), now());
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog');
insert into public.pet_members (pet_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'caregiver');
insert into public.pet_invites (pet_id, token, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('9',64), '22222222-2222-2222-2222-222222222222');

select ok(not has_function_privilege('anon','public.mfa_satisfied()','execute'), 'anon no mfa_satisfied');
select ok(not has_function_privilege('anon','public.is_pet_member(uuid)','execute'), 'anon no is_pet_member');
select ok(not has_function_privilege('anon','public.is_pet_owner(uuid)','execute'), 'anon no is_pet_owner');
select ok(not has_table_privilege('authenticated','auth.mfa_factors','select'), 'authenticated cannot read auth.mfa_factors');
select ok(not has_table_privilege('authenticated','auth.mfa_factors','delete'), 'authenticated cannot delete auth.mfa_factors');
select ok(not has_table_privilege('authenticated','auth.mfa_factors','update'), 'authenticated cannot update auth.mfa_factors');
set local role authenticated;
-- no aal claim at all, user with verified factor
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select ok(not public.mfa_satisfied(), 'no aal claim + verified factor => not satisfied');
select is((select count(*)::int from public.pets), 0, 'no aal claim: pets hidden');
-- aal claim garbage
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"AAL2"}', true);
select ok(not public.mfa_satisfied(), 'AAL2 uppercase not accepted');
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":2}', true);
select ok(not public.mfa_satisfied(), 'numeric aal not accepted');
-- non-totp verified factor also enforces
select set_config('request.jwt.claims','{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","aal":"aal1"}', true);
select ok(not public.mfa_satisfied(), 'phone factor verified enforces too');
-- user without factor, no aal claim: unchanged
select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select ok(public.mfa_satisfied(), 'plain user without aal claim satisfied');
select is((select count(*)::int from public.pets), 1, 'plain user sees pet');
select is((select count(*)::int from public.pet_invites), 1, 'owner reads invite (plain)');
select lives_ok($$select public.create_pet_invite('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, 'plain owner create invite');
-- the factor holder (caregiver) at aal1: the owner's access is not affected by other users' factors; caregiver blocked
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select is((select count(*)::int from public.pet_members), 0, 'aal1 caregiver sees no members');
select throws_ok($$insert into public.pet_members(pet_id,user_id,role) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','11111111-1111-1111-1111-111111111111','owner')$$, null, null, 'aal1 cannot insert membership directly');
with d as (delete from public.pets where id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1) select is((select count(*)::int from d), 0, 'aal1 delete pet affects 0 rows');
-- aal2 same user (caregiver) works
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is((select count(*)::int from public.pets), 1, 'aal2 sees pet');
select lives_ok($$select public.leave_pet('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, 'aal2 leave_pet works');
-- brand-new user (no factors, no membership) accepts an invite
select set_config('request.jwt.claims','{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal1"}', true);
reset role;
insert into auth.users (id, email) values ('55555555-5555-5555-5555-555555555555','new@example.test');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal1"}', true);
select lives_ok($$select public.accept_pet_invite(repeat('9',64))$$, 'new user without factor accepts invite at aal1');
select is((select count(*)::int from public.pets), 1, 'new user sees pet');
select * from finish();
rollback;
