-- Adoption of organization animals (0022_adoptions.sql): the link, the transfer with its history,
-- and the shelter's read access until the adopter ends it.
-- A = organization admin, V = vet, B = adopter, C = B's caregiver, O = outsider with a personal pet.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(85);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'admin@shelter.test'),
  ('22222222-2222-2222-2222-222222222222', 'vet@shelter.test'),
  ('33333333-3333-3333-3333-333333333333', 'adopter@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'caregiver@example.test'),
  ('55555555-5555-5555-5555-555555555555', 'outsider@example.test');
insert into public.organizations (id, name, status) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Refugio Patitas', 'approved');
insert into public.organization_members (organization_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'admin'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'vet');
insert into public.pets (id, name, species, organization_id, shelter_status, intake_date, microchip) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'Luna', 'cat', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'foster', '2026-03-12', '985112000123456'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Toby', 'dog', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'available', null, null);
insert into storage.objects (bucket_id, name) values ('documents', 'bbbbbbbb-0000-0000-0000-000000000001/a.pdf');

set local role authenticated;
-- The vet's work on Luna, which is her history.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
insert into public.documents (id, pet_id, title, storage_path) values
  ('dddddddd-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'Hemograma', 'bbbbbbbb-0000-0000-0000-000000000001/a.pdf');
insert into public.medications (id, pet_id, name) values
  ('dddddddd-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000001', 'Amoxicilina');
insert into public.medication_regimens (medication_id, dose, starts_on) values
  ('dddddddd-0000-0000-0000-000000000002', '1 comprimido', '2026-04-01');
insert into public.study_orders (pet_id, title) values ('bbbbbbbb-0000-0000-0000-000000000001', 'Ecografía');
insert into public.lab_results (pet_id, sampled_on, analyte, value_numeric) values
  ('bbbbbbbb-0000-0000-0000-000000000001', '2026-04-01', 'Glucosa', 90);
insert into public.diagnoses (pet_id, name) values ('bbbbbbbb-0000-0000-0000-000000000001', 'Anemia');
insert into public.ai_analyses (pet_id, provider, response) values
  ('bbbbbbbb-0000-0000-0000-000000000001', (enum_range(null::public.ai_provider))[1], 'Sin hallazgos');

-- ---------------------------------------------------------------------------
-- The link: organization admins only
-- ---------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.create_adoption_invite(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.get_adoption_invite(text)', 'execute')
  and not has_function_privilege('anon', 'public.accept_adoption(text)', 'execute'), 'anon cannot use adoptions');
select throws_ok($$select public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000001')$$,
  '42501', 'not_org_admin', 'a vet cannot give an animal in adoption');
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select throws_ok($$select public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000001')$$,
  '42501', 'not_org_admin', 'nor can an outsider');
select set_config('test.own', public.create_pet('Propia', 'dog')::text, true);
select throws_ok($$select public.create_adoption_invite(current_setting('test.own')::uuid)$$,
  '42501', 'not_org_admin', 'a personal pet has no adoption link');
select throws_ok($$select public.create_adoption_invite('bbbbbbbb-0000-0000-0000-00000000ffff')$$,
  '42501', 'not_org_admin', 'an unknown animal answers like a foreign one');
select set_config('test.caregiver', public.create_pet_invite(current_setting('test.own')::uuid), true);

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok($$select set_config('test.luna', public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000001'), true),
  set_config('test.luna2', public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000001'), true),
  set_config('test.toby', public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000002'), true),
  set_config('test.toby2', public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000002'), true)$$,
  'an admin creates links');
select matches(current_setting('test.luna'), '^[0-9a-f]{64}$', 'the link carries a long token');
select is((select count(*)::int from public.pet_invites where adoption), 4, 'the admin sees the pending links');
select lives_ok($$select public.revoke_pet_invite((select id from public.pet_invites where token = current_setting('test.toby2')))$$,
  'the admin revokes one');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is_empty($$select 1 from public.pet_invites$$, 'the vet does not see them');

-- An invite-only instance lets the adopter sign up with the link.
reset role;
insert into public.app_settings (id, signup_mode) values (true, 'invite_only')
  on conflict (id) do update set signup_mode = 'invite_only';
select is(public.hook_before_user_created(jsonb_build_object('user', jsonb_build_object(
    'id', '66666666-6666-6666-6666-666666666666',
    'user_metadata', jsonb_build_object('invite_token', current_setting('test.luna'))))),
  '{}'::jsonb, 'the link allows a signup');
set local role authenticated;

-- ---------------------------------------------------------------------------
-- What the adopter sees before accepting
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select results_eq($$select pet_name, species, organization_name from public.get_adoption_invite(current_setting('test.luna'))$$,
  $$values ('Luna', 'cat', 'Refugio Patitas')$$, 'the link says which animal and which shelter');
select is_empty($$select 1 from public.pets$$, 'but gives no access before accepting');
select throws_ok($$select public.get_adoption_invite(repeat('0', 64))$$, 'P0002', 'invite_not_found', 'unknown link');
select throws_ok($$select public.get_adoption_invite(current_setting('test.toby2'))$$, '22023', 'invite_revoked', 'revoked link');
select throws_ok($$select public.accept_adoption(current_setting('test.toby2'))$$, '22023', 'invite_revoked',
  'a revoked link cannot be accepted');
select throws_ok($$select public.get_adoption_invite(current_setting('test.caregiver'))$$, 'P0002', 'invite_not_found',
  'a caregiver invite is not an adoption');
select throws_ok($$select public.accept_adoption(current_setting('test.caregiver'))$$, 'P0002', 'invite_not_found',
  'nor can it be accepted as one');
select throws_ok($$select public.accept_pet_invite(current_setting('test.luna'))$$, 'P0002', 'invite_not_found',
  'an adoption link does not add a caregiver');
reset role;
update public.pet_invites set created_at = now() - interval '8 days', expires_at = now() - interval '1 day'
  where token = current_setting('test.toby');
set local role authenticated;
select throws_ok($$select public.get_adoption_invite(current_setting('test.toby'))$$, '22023', 'invite_expired', 'expired link');
select throws_ok($$select public.accept_adoption(current_setting('test.toby'))$$, '22023', 'invite_expired',
  'an expired link cannot be accepted');

-- ---------------------------------------------------------------------------
-- Accepting moves the animal with its history
-- ---------------------------------------------------------------------------
select is(public.accept_adoption(current_setting('test.luna')), 'bbbbbbbb-0000-0000-0000-000000000001'::uuid,
  'the adopter accepts');
select results_eq($$select organization_id, shelter_status, intake_date, microchip from public.pets
    where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  $$values (null::uuid, null::text, null::date, '985112000123456')$$, 'the animal is personal and keeps its microchip');
select results_eq($$select user_id, role from public.pet_members where pet_id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  $$values ('33333333-3333-3333-3333-333333333333'::uuid, 'owner')$$, 'the adopter is its only member and owner');
select is((select count(*)::int from public.documents) + (select count(*)::int from public.medications)
  + (select count(*)::int from public.medication_regimens) + (select count(*)::int from public.study_orders)
  + (select count(*)::int from public.lab_results) + (select count(*)::int from public.diagnoses)
  + (select count(*)::int from public.ai_analyses), 7,
  'the adopter has the whole history');
select is((select count(*)::int from storage.objects), 1, 'and the files');
select results_eq($$select organization_name, intake_date, adopted_at from public.adoptions$$,
  $$values ('Refugio Patitas', date '2026-03-12', now())$$, 'the adoption is recorded');
select is((select count(*)::int from public.activity_log where actor_name like '%@shelter.test'), 0,
  'the change history does not give the adopter the team''s emails');
select cmp_ok((select count(*)::int from public.activity_log where actor_name = 'Refugio Patitas'), '>=', 6,
  'it names the shelter instead');
select is(public.accept_adoption(current_setting('test.luna')), 'bbbbbbbb-0000-0000-0000-000000000001'::uuid,
  'accepting twice is harmless');
select isnt_empty($$select 1 from public.pet_invites where token = current_setting('test.luna') and accepted_by = auth.uid()$$,
  'the adopter who opens the link again is recognized');
select lives_ok($$update public.pets set notes = 'Duerme en el sofá' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  'the adopter edits the animal');
select lives_ok($$insert into public.documents (pet_id, title, storage_path) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'Vacuna', 'bbbbbbbb-0000-0000-0000-000000000001/b.pdf')$$, 'and adds to its history');
select is_empty($$select 1 from public.organizations$$, 'the adopter does not join the organization');

select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select throws_ok($$select public.accept_adoption(current_setting('test.luna'))$$, '22023', 'invite_used', 'a link works once');
select throws_ok($$select public.accept_adoption(current_setting('test.luna2'))$$, '22023', 'invite_revoked',
  'the animal''s other links stop working');
select is_empty($$select 1 from public.pets where id <> current_setting('test.own')::uuid$$, 'an outsider sees nothing of it');
select is_empty($$select 1 from public.adoptions$$, 'nor the adoption');

-- ---------------------------------------------------------------------------
-- The shelter keeps reading, and only reading
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select results_eq($$select name, notes from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  $$values ('Luna', 'Duerme en el sofá')$$, 'the team still sees the animal, with later changes');
select set_eq($$select title from public.documents$$, $$values ('Hemograma'), ('Vacuna')$$, 'its documents, with later ones');
select is((select count(*)::int from public.medications) + (select count(*)::int from public.medication_regimens)
  + (select count(*)::int from public.study_orders) + (select count(*)::int from public.lab_results)
  + (select count(*)::int from public.diagnoses) + (select count(*)::int from public.ai_analyses), 6,
  'and the rest of its history');
select is((select count(*)::int from storage.objects), 1, 'and its files');
select is((select count(*)::int from public.adoptions), 1, 'the team sees the adoption');
select is_empty($$select 1 from public.pet_members$$, 'but not who adopted');
select ok(not public.is_pet_member('bbbbbbbb-0000-0000-0000-000000000001'), 'the team is no longer a member');
select is_empty($$update public.pets set name = 'X' where id = 'bbbbbbbb-0000-0000-0000-000000000001' returning 1$$,
  'the team cannot edit the animal');
select is_empty($$update public.documents set title = 'X' returning 1$$, 'nor its documents');
select is_empty($$delete from public.documents returning 1$$, 'nor delete them');
select is_empty($$update public.medications set name = 'X' returning 1$$, 'nor its medication');
select is_empty($$update public.medication_regimens set dose = 'X' returning 1$$, 'nor its doses');
select is_empty($$delete from public.lab_results returning 1$$, 'nor delete results');
select throws_ok($$insert into public.diagnoses (pet_id, name) values ('bbbbbbbb-0000-0000-0000-000000000001', 'X')$$,
  '42501', null, 'nor add records');
select throws_ok($$insert into public.medication_regimens (medication_id, dose, starts_on) values
  ('dddddddd-0000-0000-0000-000000000002', 'X', '2026-05-01')$$, '42501', null, 'nor add doses');
select throws_ok($$insert into storage.objects (bucket_id, name) values
  ('documents', 'bbbbbbbb-0000-0000-0000-000000000001/c.pdf')$$, '42501', null, 'nor upload files');
select throws_ok($$insert into public.adoptions (pet_id, organization_id, organization_name) values
  ('bbbbbbbb-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'X')$$, '42501', null,
  'adoptions are only created by accepting a link');

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is_empty($$select 1 from public.activity_log where pet_id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  'an admin does not read the change history any more');
select is_empty($$delete from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001' returning 1$$, 'nor deletes the animal');
select throws_ok($$select public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000001')$$,
  '42501', 'not_org_admin', 'nor gives it in adoption again');
select is_empty($$delete from public.adoptions returning 1$$, 'nor changes the record');

-- The second factor also guards the read access.
reset role;
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at) values
  (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'app', 'totp', 'verified', now(), now());
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal1"}', true);
select is_empty($$select 1 from public.documents$$, 'aal1: a member with a second factor sees nothing');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select isnt_empty($$select 1 from public.documents$$, 'aal2: the member reads it');

-- ---------------------------------------------------------------------------
-- The owner ends the access
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select set_config('test.care', public.create_pet_invite('bbbbbbbb-0000-0000-0000-000000000001'), true);
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select is(public.accept_pet_invite(current_setting('test.care')), 'bbbbbbbb-0000-0000-0000-000000000001'::uuid,
  'caregiver invites keep working');
select isnt_empty($$select 1 from public.adoptions$$, 'a caregiver sees that the shelter has access');
select is_empty($$delete from public.adoptions returning 1$$, 'but cannot end it');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select isnt_empty($$delete from public.adoptions where pet_id = 'bbbbbbbb-0000-0000-0000-000000000001' returning 1$$,
  'the owner ends it');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select results_eq($$select name from public.pets$$, $$values ('Toby')$$, 'the team only sees its own animals');
select is((select count(*)::int from public.documents) + (select count(*)::int from storage.objects), 0, 'and nothing of its history');

-- ---------------------------------------------------------------------------
-- A link lasts as long as its creator is an admin of the organization
-- ---------------------------------------------------------------------------
reset role;
insert into public.organization_members (organization_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'admin');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select set_config('test.demoted', public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000002'), true);
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('test.kept', public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000002'), true);
select public.set_organization_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'vet');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.accept_adoption(current_setting('test.demoted'))$$, '22023', 'invite_revoked',
  'the link of a demoted admin stops working');
reset role;
select is(public.hook_before_user_created(jsonb_build_object('user', jsonb_build_object(
    'id', '77777777-7777-7777-7777-777777777777',
    'user_metadata', jsonb_build_object('invite_token', current_setting('test.demoted'))))) -> 'error' ->> 'message',
  'signup_requires_invite', 'nor does it allow a signup');
set local role authenticated;
select lives_ok($$select public.get_adoption_invite(current_setting('test.kept'))$$, 'the other admins'' links keep working');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select public.set_organization_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'admin');
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select set_config('test.removed', public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000002'), true);
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select public.remove_organization_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.accept_adoption(current_setting('test.removed'))$$, '22023', 'invite_revoked',
  'nor does the link of a removed one');
reset role;
insert into public.organization_members (organization_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'admin');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select set_config('test.deleted', public.create_adoption_invite('bbbbbbbb-0000-0000-0000-000000000002'), true);
reset role;
delete from auth.users where id = '44444444-4444-4444-4444-444444444444';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.accept_adoption(current_setting('test.deleted'))$$, '22023', 'invite_revoked',
  'nor the link of a deleted account');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.pet_invites where revoked_at is not null and token in
  (current_setting('test.demoted'), current_setting('test.removed'), current_setting('test.deleted'))), 3,
  'none of them is listed as pending');
select is((select revoked_at from public.pet_invites where token = current_setting('test.kept')), null,
  'the links of the remaining admins are');
reset role;
select is((select revoked_at from public.pet_invites where token = current_setting('test.caregiver')), null,
  'and caregiver invites are not touched');
set local role authenticated;

-- ---------------------------------------------------------------------------
-- A write of the team that was under way when the animal was adopted
-- ---------------------------------------------------------------------------
-- The policy is checked with the state at the start of the statement, as in a write that waits for
-- the adoption to finish. The transfer happens in the same statement to reproduce it in one session.
reset role;
create function pg_temp.adopt_toby() returns uuid language plpgsql security definer as $$
begin
  insert into public.pet_members (pet_id, user_id, role)
  values ('bbbbbbbb-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'owner');
  update public.pets set organization_id = null, shelter_status = null, intake_date = null
  where id = 'bbbbbbbb-0000-0000-0000-000000000002';
  return 'bbbbbbbb-0000-0000-0000-000000000002';
end;
$$;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
insert into public.medications (id, pet_id, name) values
  ('dddddddd-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000002', 'Ivermectina');
insert into public.diagnoses (id, pet_id, name) values
  ('dddddddd-0000-0000-0000-000000000004', 'bbbbbbbb-0000-0000-0000-000000000002', 'Sarna');
select throws_ok($$insert into public.diagnoses (pet_id, name) select pg_temp.adopt_toby(), 'Tarde'$$,
  '42501', 'not_a_member', 'a late insert is refused');
select throws_ok($$update public.diagnoses set name = 'Tarde' || left(pg_temp.adopt_toby()::text, 0)
  where id = 'dddddddd-0000-0000-0000-000000000004'$$, '42501', 'not_a_member', 'a late update is refused');
select throws_ok($$insert into public.medication_regimens (medication_id, dose, starts_on)
  select 'dddddddd-0000-0000-0000-000000000003', 'Tarde' || left(pg_temp.adopt_toby()::text, 0), '2026-05-01'$$,
  '42501', 'not_a_member', 'and so is a late dose');
select lives_ok($$insert into public.diagnoses (pet_id, name) values ('bbbbbbbb-0000-0000-0000-000000000002', 'Otitis')$$,
  'the team writes normally before the adoption');
-- For the animal itself, losing the membership in the same statement reproduces it.
reset role;
create function pg_temp.leave_org() returns text language sql security definer as $$
  delete from public.organization_members where user_id = auth.uid() returning '';
$$;
set local role authenticated;
select throws_ok($$update public.pets set name = 'Tarde' || pg_temp.leave_org() where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '42501', 'not_a_member', 'a late update of the animal is refused');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok($$delete from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000002' and pg_temp.leave_org() = ''$$,
  '42501', 'not_a_member', 'a late delete of the animal is refused');
select lives_ok($$update public.pets set notes = 'Sociable' where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  'the admin edits the animal normally before the adoption');

-- ---------------------------------------------------------------------------
-- The adopter's account is deleted: nobody could end the access any more
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select public.accept_adoption(current_setting('test.kept'));
select lives_ok($$delete from public.medications where id = 'dddddddd-0000-0000-0000-000000000003'$$, 'the adopter deletes records');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select isnt_empty($$select 1 from public.pets where name = 'Toby'$$, 'the team reads the adopted animal');
reset role;
delete from auth.users where id = '33333333-3333-3333-3333-333333333333';
set local role authenticated;
select is_empty($$select 1 from public.pets where name = 'Toby'$$, 'until its owner''s account is deleted');

select * from finish();
rollback;
