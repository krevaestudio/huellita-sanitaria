-- Organizations (0016_organizations.sql): shelters and rescuers own animals; their members reach
-- them like personal pet members. Admins act as owners; vets and volunteers edit the health record
-- but do not delete animals or read the change log. A platform admin approves each organization.
-- P = platform admin, A = org admin (creator), V = vet, O = outsider with a personal pet,
-- M = volunteer with a verified second factor.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(43);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'platform@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'org-admin@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'vet@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@example.test'),
  ('55555555-5555-5555-5555-555555555555', 'volunteer@example.test');
insert into public.platform_admins (user_id) values ('11111111-1111-1111-1111-111111111111');
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '55555555-5555-5555-5555-555555555555', 'phone', 'totp',
   'verified', now(), now());
-- Outsider O's personal pet.
insert into public.pets (id, name, species) values ('99999999-9999-9999-9999-999999999999', 'Personal', 'dog');
insert into public.pet_members (pet_id, user_id, role) values
  ('99999999-9999-9999-9999-999999999999', '44444444-4444-4444-4444-444444444444', 'owner');

-- Anon cannot create organizations.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.create_organization('Refugio Anon')$$, '42501', null, 'anon cannot create an organization');

-- A creates an organization: pending, A is its admin.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select lives_ok($$select set_config('test.org', public.create_organization('  Refugio Patitas  ')::text, true)$$,
  'A creates an organization');
select results_eq($$select name, status from public.organizations$$, $$values ('Refugio Patitas', 'pending')$$,
  'the organization starts pending, with a trimmed name');
select results_eq($$select role from public.organization_members where user_id = auth.uid()$$, $$values ('admin')$$,
  'the creator is its admin');
select throws_ok($$select public.create_organization('   ')$$, 'organization_name_required', 'the name is required');
select throws_ok($$select public.create_org_pet(current_setting('test.org')::uuid, 'Firulais', 'dog')$$,
  'organization_not_approved', 'no animals while the organization is pending');
select throws_ok($$select public.set_organization_status(current_setting('test.org')::uuid, 'approved')$$,
  'not_platform_admin', 'an org admin cannot approve their own organization');
select throws_ok($$update public.organizations set status = 'approved'$$, '42501', null,
  'nor can they approve it by writing the table');

-- Outsider O sees nothing of it.
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select is_empty($$select 1 from public.organizations$$, 'an outsider does not see the organization');

-- Platform admin P sees and approves it.
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is((select status from public.organizations where id = current_setting('test.org')::uuid), 'pending',
  'a platform admin sees pending organizations');
select throws_ok($$select public.set_organization_status(current_setting('test.org')::uuid, 'archived')$$,
  'invalid_organization_status', 'the status must be pending, approved or rejected');
select lives_ok($$select public.set_organization_status(current_setting('test.org')::uuid, 'approved')$$,
  'a platform admin approves the organization');

-- Team: V is a vet, M a volunteer (team management UI is T5; rows inserted directly here).
reset role;
insert into public.organization_members (organization_id, user_id, role) values
  (current_setting('test.org')::uuid, '33333333-3333-3333-3333-333333333333', 'vet'),
  (current_setting('test.org')::uuid, '55555555-5555-5555-5555-555555555555', 'volunteer');
select throws_ok($$insert into public.organization_members (organization_id, user_id, role)
  values (current_setting('test.org')::uuid, '44444444-4444-4444-4444-444444444444', 'owner')$$,
  '23514', null, 'roles are admin, vet or volunteer');
set local role authenticated;

-- V (vet) adds an animal: owned by the organization, no personal owner row.
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select lives_ok($$select set_config('test.pet', public.create_org_pet(current_setting('test.org')::uuid, 'Firulais', 'dog')::text, true)$$,
  'a vet adds an animal to the approved organization');
reset role;
select is((select organization_id::text from public.pets where id = current_setting('test.pet')::uuid),
  current_setting('test.org'), 'the animal belongs to the organization');
select is((select count(*)::int from public.pet_members where pet_id = current_setting('test.pet')::uuid), 0,
  'an organization animal has no personal members');
set local role authenticated;
select is((select count(*)::int from public.organization_members), 3, 'a member sees the whole team');
select results_eq($$select name from public.pets$$, $$values ('Firulais')$$, 'the vet sees the animal');
select lives_ok($$insert into public.medications (pet_id, name) values (current_setting('test.pet')::uuid, 'Antiparasitario')$$,
  'the vet adds a medication');
select lives_ok($$update public.pets set name = 'Firu' where id = current_setting('test.pet')::uuid$$, 'the vet edits the animal');
select throws_ok($$update public.pets set organization_id = null where id = current_setting('test.pet')::uuid$$,
  'pet_organization_immutable', 'the vet cannot take the animal out of the organization');
delete from public.pets where id = current_setting('test.pet')::uuid;
select is((select count(*)::int from public.pets where id = current_setting('test.pet')::uuid), 1,
  'the vet cannot delete the animal');
select is_empty($$select 1 from public.activity_log$$, 'the vet cannot read the change log');
select throws_ok($$select public.create_org_pet(current_setting('test.org')::uuid, 'X', 'unicorn')$$,
  'invalid_species', 'species are checked like personal pets');

-- M (volunteer with a second factor): only from an aal2 session.
select set_config('request.jwt.claims',
  '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal1"}', true);
select is_empty($$select 1 from public.pets$$, 'aal1: the volunteer does not see the animal');
select set_config('request.jwt.claims',
  '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal2"}', true);
select results_eq($$select name from public.pets$$, $$values ('Firu')$$, 'aal2: the volunteer sees the animal');

-- Outsider O: no access to the animal, cannot add animals, cannot push their pet into the organization.
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select results_eq($$select name from public.pets$$, $$values ('Personal')$$, 'the outsider sees only their own pet');
select is_empty($$select 1 from public.medications$$, 'the outsider sees no organization records');
select throws_ok($$select public.create_org_pet(current_setting('test.org')::uuid, 'Intruso', 'cat')$$,
  'not_organization_member', 'an outsider cannot add animals to the organization');
select throws_ok($$update public.pets set organization_id = current_setting('test.org')::uuid
  where id = '99999999-9999-9999-9999-999999999999'$$,
  'pet_organization_immutable', 'an owner cannot move a personal pet into an organization');

-- A (org admin): owner powers over organization animals.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select ok(public.is_pet_owner(current_setting('test.pet')::uuid), 'the org admin counts as owner of the animal');
select isnt_empty($$select 1 from public.activity_log where pet_id = current_setting('test.pet')::uuid$$,
  'the org admin reads the change log');
delete from public.pets where id = current_setting('test.pet')::uuid;
reset role;
select is((select count(*)::int from public.pets where id = current_setting('test.pet')::uuid), 0,
  'the org admin deletes the animal');

-- Status changes after approval: a rejected (or pending again) organization adds no animals.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_status('00000000-0000-0000-0000-000000000000', 'approved')$$,
  'organization_not_found', 'an unknown organization is reported');
select public.set_organization_status(current_setting('test.org')::uuid, 'rejected');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.create_org_pet(current_setting('test.org')::uuid, 'Rex', 'dog')$$,
  'organization_not_approved', 'no animals once the organization is rejected');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select public.set_organization_status(current_setting('test.org')::uuid, 'pending');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.create_org_pet(current_setting('test.org')::uuid, 'Rex', 'dog')$$,
  'organization_not_approved', 'no animals while it is pending again');

-- Clients cannot create an animal inside an organization by writing the table.
select throws_ok($$insert into public.pets (name, species, organization_id)
  values ('Colado', 'dog', current_setting('test.org')::uuid)$$, '42501', null,
  'a member cannot insert an organization animal directly');

-- is_org_admin: admins only, and (below) only with the second factor satisfied.
select ok(not public.is_org_admin(current_setting('test.org')::uuid), 'a vet is not an org admin');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select ok(public.is_org_admin(current_setting('test.org')::uuid), 'the creator is an org admin');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select ok(not public.is_org_admin(current_setting('test.org')::uuid), 'an outsider is not an org admin');
reset role;
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', 'phone', 'totp',
   'verified', now(), now());
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal1"}', true);
select ok(not public.is_org_admin(current_setting('test.org')::uuid), 'aal1: an admin with a second factor is not an org admin yet');
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select ok(public.is_org_admin(current_setting('test.org')::uuid), 'aal2: an admin with a second factor is an org admin');
reset role;
-- Leave the organization approved, as the earlier tests had it.
update public.organizations set status = 'approved' where id = current_setting('test.org')::uuid;

-- An organization with animals cannot be deleted (its animals would lose every member).
insert into public.pets (id, name, species, organization_id, shelter_status) values
  ('88888888-8888-8888-8888-888888888888', 'Michi', 'cat', current_setting('test.org')::uuid, 'available');
select throws_ok($$delete from public.organizations where id = current_setting('test.org')::uuid$$,
  '23503', null, 'an organization with animals cannot be deleted');

select * from finish();
rollback;
