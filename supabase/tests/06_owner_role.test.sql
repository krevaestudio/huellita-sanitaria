-- Owner role (0009_access_and_integrity.sql): one owner per pet, owner-only member management,
-- invite revocation, leaving and ownership transfer. O = owner, C = caregiver, X = outsider.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(43);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'caregiver@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'outsider@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'second@example.test');
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Pet B', 'cat');
insert into public.pet_members (pet_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'caregiver'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'caregiver'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 'owner');
insert into public.pet_invites (id, pet_id, token, created_by) values
  ('a1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('1', 64),
   '11111111-1111-1111-1111-111111111111'),
  ('a1000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', repeat('2', 64),
   '11111111-1111-1111-1111-111111111111');

-- ---------------------------------------------------------------------------
-- Schema
-- ---------------------------------------------------------------------------
select has_column('public', 'pet_members', 'role', 'pet_members has a role column');
select col_default_is('public', 'pet_members', 'role', 'caregiver', 'new members default to caregiver');
select throws_ok(
  $$insert into public.pet_members (pet_id, user_id, role)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'admin')$$,
  '23514', null, 'role only accepts owner or caregiver');
select throws_ok(
  $$insert into public.pet_members (pet_id, user_id, role)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'owner')$$,
  '23505', null, 'a pet cannot have two owners');
select has_column('public', 'pet_invites', 'revoked_at', 'pet_invites has revoked_at');

-- Anon cannot call any of the new functions.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.remove_pet_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'anon cannot remove members');
select throws_ok($$select public.leave_pet('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, '42501', null, 'anon cannot leave');
select throws_ok($$select public.transfer_pet_ownership('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'anon cannot transfer ownership');
select throws_ok($$select public.revoke_pet_invite('a1000000-0000-0000-0000-000000000001')$$, '42501', null,
  'anon cannot revoke invites');

-- ---------------------------------------------------------------------------
-- Caregiver C
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select results_eq($$select role from public.pet_members where user_id = '11111111-1111-1111-1111-111111111111'$$,
  $$values ('owner'::text)$$, 'members can see who the owner is');
select throws_ok($$select public.create_pet_invite('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, '42501', 'not_owner',
  'a caregiver cannot create invites');
select is_empty($$select 1 from public.pet_invites$$, 'a caregiver cannot read invite tokens');
select throws_ok($$select public.revoke_pet_invite('a1000000-0000-0000-0000-000000000001')$$, '42501', 'not_owner',
  'a caregiver cannot revoke invites');
select throws_ok($$select public.remove_pet_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444')$$,
  '42501', 'not_owner', 'a caregiver cannot remove another caregiver');
select throws_ok($$select public.transfer_pet_ownership('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222')$$,
  '42501', 'not_owner', 'a caregiver cannot take ownership');
select is_empty($$delete from public.pets where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1$$,
  'a caregiver cannot delete the pet');
select lives_ok($$update public.pets set notes = 'by caregiver' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'a caregiver can still edit the pet');
select is_empty($$update public.pet_members set role = 'owner' returning 1$$,
  'a caregiver cannot promote themselves directly');

-- ---------------------------------------------------------------------------
-- Outsider X (owner of another pet)
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.remove_pet_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222')$$,
  '42501', 'not_owner', 'an outsider cannot remove members');
select throws_ok($$select public.revoke_pet_invite('a1000000-0000-0000-0000-000000000001')$$, '42501', 'not_owner',
  'an outsider cannot revoke invites');
select throws_ok($$select public.leave_pet('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, '42501', 'not_a_member',
  'an outsider cannot leave a pet they do not belong to');
select is_empty($$delete from public.pets where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1$$,
  'an outsider cannot delete the pet');

-- ---------------------------------------------------------------------------
-- Owner O
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select results_eq($$select count(*)::int from public.pet_invites$$, $$values (2)$$, 'the owner reads the invites');
select matches(public.create_pet_invite('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), '^[0-9a-f]{64}$',
  'the owner creates invites');
select lives_ok($$select public.revoke_pet_invite('a1000000-0000-0000-0000-000000000001')$$, 'the owner revokes an invite');
select isnt((select revoked_at from public.pet_invites where id = 'a1000000-0000-0000-0000-000000000001'), null,
  'the revoked invite has revoked_at');
select throws_ok($$select public.remove_pet_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111')$$,
  '22023', 'cannot_remove_self', 'the owner cannot remove themselves');
select throws_ok($$select public.leave_pet('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, '22023', 'owner_must_transfer',
  'the owner cannot leave without transferring');
select throws_ok($$select public.transfer_pet_ownership('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333')$$,
  'P0002', 'member_not_found', 'ownership can only go to a member');
select lives_ok($$select public.remove_pet_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444')$$,
  'the owner removes a caregiver');
select is_empty($$select 1 from public.pet_members where user_id = '44444444-4444-4444-4444-444444444444'$$,
  'the removed caregiver is gone');

-- The revoked invite can be neither accepted nor used to sign up.
select set_config('request.jwt.claims',
  '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok($$select public.accept_pet_invite(repeat('1', 64))$$, '22023', 'invite_revoked',
  'a revoked invite cannot be accepted');
select is_empty($$select 1 from public.pets$$, 'the removed caregiver no longer sees the pet');
reset role;
update public.app_settings set signup_mode = 'invite_only';
select is(
  public.hook_before_user_created(jsonb_build_object('user', jsonb_build_object('email', 'n@example.test',
    'user_metadata', jsonb_build_object('invite_token', repeat('1', 64))))),
  '{"error": {"http_code": 403, "message": "signup_requires_invite"}}'::jsonb,
  'signup with a revoked invite token is rejected');

-- Transfer to C: atomic swap.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.transfer_pet_ownership('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222')$$,
  'the owner transfers ownership to a caregiver');
select results_eq(
  $$select user_id, role from public.pet_members where pet_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' order by user_id$$,
  $$values ('11111111-1111-1111-1111-111111111111'::uuid, 'caregiver'::text),
           ('22222222-2222-2222-2222-222222222222'::uuid, 'owner'::text)$$,
  'roles are swapped');
select throws_ok($$select public.create_pet_invite('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, '42501', 'not_owner',
  'the former owner can no longer create invites');
select lives_ok($$select public.leave_pet('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, 'the former owner can leave');
select is_empty($$select 1 from public.pets where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'after leaving, the pet is no longer visible');

-- New owner C deletes the pet: cascades to memberships and invites.
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select results_eq($$delete from public.pets where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning name$$,
  $$values ('Pet A'::text)$$, 'the owner deletes the pet');
reset role;
select is_empty($$select 1 from public.pet_invites where pet_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'deleting the pet removes its invites');

-- ---------------------------------------------------------------------------
-- create_pet makes the caller the owner; deleting the owner's account promotes a caregiver
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select public.create_pet('Nube', 'cat');
select results_eq($$select m.role from public.pet_members m join public.pets p on p.id = m.pet_id where p.name = 'Nube'$$,
  $$values ('owner'::text)$$, 'create_pet makes the creator the owner');
reset role;
insert into public.pet_members (pet_id, user_id, created_at)
  select id, '44444444-4444-4444-4444-444444444444', now() + interval '1 minute' from public.pets where name = 'Nube';
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select results_eq($$select m.user_id, m.role from public.pet_members m join public.pets p on p.id = m.pet_id where p.name = 'Nube'$$,
  $$values ('44444444-4444-4444-4444-444444444444'::uuid, 'owner'::text)$$,
  'when the owner account is deleted, the earliest remaining caregiver becomes owner');

select * from finish();
rollback;
