-- Organization team (0017_organization_team.sql): invites with a role, team management with a
-- last-admin guard, promotion when the last admin's account is deleted, one donation link and a
-- storage limit for organization animals.
-- P = platform admin, A = org admin (creator), V = vet, M = volunteer, O = outsider,
-- B = invited later (becomes admin through an invite), N = invited as a vet.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(94);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'platform@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'org-admin@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'vet@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@example.test'),
  ('55555555-5555-5555-5555-555555555555', 'volunteer@example.test'),
  ('66666666-6666-6666-6666-666666666666', 'second-admin@example.test'),
  ('77777777-7777-7777-7777-777777777777', 'newcomer@example.test');
insert into public.platform_admins (user_id) values ('11111111-1111-1111-1111-111111111111');

-- Anon cannot call any of the new functions.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.create_organization_invite('00000000-0000-0000-0000-000000000000', 'vet')$$,
  '42501', null, 'anon cannot create an organization invite');
select throws_ok($$select public.accept_organization_invite('x')$$, '42501', null, 'anon cannot accept an organization invite');
select throws_ok($$select public.leave_organization('00000000-0000-0000-0000-000000000000')$$, '42501', null,
  'anon cannot leave an organization');
select throws_ok($$select public.set_organization_donation_link('00000000-0000-0000-0000-000000000000', 'x')$$,
  '42501', null, 'anon cannot set a donation link');
select throws_ok($$select public.set_organization_storage_limit('00000000-0000-0000-0000-000000000000', 5)$$,
  '42501', null, 'anon cannot set a storage limit');

-- A creates the organization, P approves it; V and M join directly (invites are tested below).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('test.org', public.create_organization('Refugio Patitas')::text, true);
select set_config('test.org2', public.create_organization('Otro Refugio')::text, true);
reset role;
insert into public.organization_members (organization_id, user_id, role) values
  (current_setting('test.org')::uuid, '33333333-3333-3333-3333-333333333333', 'vet'),
  (current_setting('test.org')::uuid, '55555555-5555-5555-5555-555555555555', 'volunteer');
select is((select donation_link from public.organizations where id = current_setting('test.org')::uuid), null,
  'an organization starts without a donation link');
select is((select storage_limit_bytes from public.organizations where id = current_setting('test.org')::uuid),
  1073741824::bigint, 'an organization starts with a 1 GiB storage limit');
set local role authenticated;

-- ---------------------------------------------------------------- invites
-- Roles that are not admins, and outsiders, cannot create invites.
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.create_organization_invite(current_setting('test.org')::uuid, 'vet')$$,
  'not_org_admin', 'a vet cannot create an invite');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok($$select public.create_organization_invite(current_setting('test.org')::uuid, 'vet')$$,
  'not_org_admin', 'an outsider cannot create an invite');
select is_empty($$select 1 from public.organization_invites$$, 'an outsider reads no invites');

-- A creates invites.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok($$select public.create_organization_invite(current_setting('test.org')::uuid, 'owner')$$,
  'invalid_organization_role', 'an invite role must be admin, vet or volunteer');
select throws_ok($$select public.create_organization_invite(current_setting('test.org2')::uuid, 'owner')$$,
  'invalid_organization_role', 'the role is validated for any of the admin''s organizations');
select throws_ok($$select public.create_organization_invite('00000000-0000-0000-0000-000000000000', 'vet')$$,
  'not_org_admin', 'an unknown organization answers like a foreign one');
select lives_ok($$select set_config('test.invite_admin', public.create_organization_invite(current_setting('test.org')::uuid, 'admin'), true)$$,
  'an org admin creates an admin invite');
select lives_ok($$select set_config('test.invite_vet', public.create_organization_invite(current_setting('test.org')::uuid, 'vet'), true)$$,
  'an org admin creates a vet invite');
select is(length(current_setting('test.invite_vet')), 64, 'the token has 64 characters');
select is((select count(*)::int from public.organization_invites), 2, 'the org admin reads the invites of the organization');
select is((select role from public.organization_invites where token = current_setting('test.invite_vet')), 'vet',
  'the invite stores its role');
select ok((select expires_at > now() + interval '6 days 23 hours' and expires_at < now() + interval '7 days 1 hour'
  from public.organization_invites where token = current_setting('test.invite_vet')), 'an invite lasts 7 days');
select throws_ok($$insert into public.organization_invites (organization_id, role)
  values (current_setting('test.org')::uuid, 'admin')$$, '42501', null, 'clients cannot write invites directly');

-- The vet cannot read invites (tokens grant access).
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select is_empty($$select 1 from public.organization_invites$$, 'a vet does not read invites');

-- Accept: unknown token, then B joins as admin.
select set_config('request.jwt.claims', '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}', true);
select throws_ok($$select public.accept_organization_invite('nope')$$, 'invite_not_found', 'an unknown token is rejected');
select is(public.accept_organization_invite(current_setting('test.invite_admin'))::text, current_setting('test.org'),
  'accepting returns the organization id');
select is((select role from public.organization_members where organization_id = current_setting('test.org')::uuid
  and user_id = auth.uid()), 'admin', 'the invitee joins with the invited role');
-- A used invite cannot be reused by someone else.
select set_config('request.jwt.claims', '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}', true);
select throws_ok($$select public.accept_organization_invite(current_setting('test.invite_admin'))$$,
  'invite_used', 'a used invite cannot be reused');
-- Members of the organization accepting again get the id back and keep their role.
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select is(public.accept_organization_invite(current_setting('test.invite_admin'))::text, current_setting('test.org'),
  'a member accepting an invite gets the organization id');
select is((select role from public.organization_members where organization_id = current_setting('test.org')::uuid
  and user_id = auth.uid()), 'vet', 'and keeps their current role');

-- Revoke: only admins; revoked invites do not work; used invites cannot be revoked.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('test.invite_id', (select id::text from public.organization_invites
  where token = current_setting('test.invite_vet')), true);
select set_config('test.invite_used_id', (select id::text from public.organization_invites
  where token = current_setting('test.invite_admin')), true);
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.revoke_organization_invite(current_setting('test.invite_id')::uuid)$$,
  'not_org_admin', 'a vet cannot revoke an invite');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok($$select public.revoke_organization_invite('00000000-0000-0000-0000-000000000000')$$,
  'not_org_admin', 'an unknown invite answers like a foreign one');
select throws_ok($$select public.revoke_organization_invite(current_setting('test.invite_used_id')::uuid)$$,
  'invite_used', 'a used invite cannot be revoked');
select lives_ok($$select public.revoke_organization_invite(current_setting('test.invite_id')::uuid)$$, 'an admin revokes an invite');
select lives_ok($$select public.revoke_organization_invite(current_setting('test.invite_id')::uuid)$$, 'revoking twice is harmless');
select set_config('request.jwt.claims', '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}', true);
select throws_ok($$select public.accept_organization_invite(current_setting('test.invite_vet'))$$,
  'invite_revoked', 'a revoked invite cannot be accepted');

-- Expired invites.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('test.invite_old', public.create_organization_invite(current_setting('test.org')::uuid, 'volunteer'), true);
reset role;
update public.organization_invites set created_at = now() - interval '8 days', expires_at = now() - interval '1 day'
  where token = current_setting('test.invite_old');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}', true);
select throws_ok($$select public.accept_organization_invite(current_setting('test.invite_old'))$$,
  'invite_expired', 'an expired invite cannot be accepted');

-- N accepts a fresh volunteer invite and is recorded as the acceptor.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('test.invite_vol', public.create_organization_invite(current_setting('test.org')::uuid, 'volunteer'), true);
select set_config('request.jwt.claims', '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}', true);
select lives_ok($$select public.accept_organization_invite(current_setting('test.invite_vol'))$$, 'the newcomer accepts a volunteer invite');
select is((select role from public.organization_members where organization_id = current_setting('test.org')::uuid
  and user_id = auth.uid()), 'volunteer', 'the newcomer is a volunteer');
reset role;
select is((select accepted_by::text from public.organization_invites where token = current_setting('test.invite_vol')),
  '77777777-7777-7777-7777-777777777777', 'the invite records who accepted it');
select isnt((select accepted_at from public.organization_invites where token = current_setting('test.invite_vol')), null,
  'and when');
set local role authenticated;

-- ---------------------------------------------------------------- team management
-- Team now: A admin, B admin, V vet, M volunteer, N volunteer.
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_member_role(current_setting('test.org')::uuid, '55555555-5555-5555-5555-555555555555', 'vet')$$,
  'not_org_admin', 'a vet cannot change roles');
select throws_ok($$select public.remove_organization_member(current_setting('test.org')::uuid, '55555555-5555-5555-5555-555555555555')$$,
  'not_org_admin', 'a vet cannot remove members');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_member_role(current_setting('test.org')::uuid, '55555555-5555-5555-5555-555555555555', 'admin')$$,
  'not_org_admin', 'an outsider cannot change roles');
select throws_ok($$select public.leave_organization(current_setting('test.org')::uuid)$$,
  'not_organization_member', 'an outsider cannot leave an organization they do not belong to');

select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_member_role(current_setting('test.org')::uuid, '55555555-5555-5555-5555-555555555555', 'owner')$$,
  'invalid_organization_role', 'a role must be admin, vet or volunteer');
select throws_ok($$select public.set_organization_member_role(current_setting('test.org')::uuid, '44444444-4444-4444-4444-444444444444', 'vet')$$,
  'member_not_found', 'only members have a role');
select lives_ok($$select public.set_organization_member_role(current_setting('test.org')::uuid, '55555555-5555-5555-5555-555555555555', 'vet')$$,
  'an admin changes a role');
select is((select role from public.organization_members where user_id = '55555555-5555-5555-5555-555555555555'
  and organization_id = current_setting('test.org')::uuid), 'vet', 'the role changed');
-- Two admins: one can demote the other (and themselves).
select lives_ok($$select public.set_organization_member_role(current_setting('test.org')::uuid, '66666666-6666-6666-6666-666666666666', 'volunteer')$$,
  'an admin demotes another admin while one admin remains');
select throws_ok($$select public.set_organization_member_role(current_setting('test.org')::uuid, '22222222-2222-2222-2222-222222222222', 'vet')$$,
  'last_admin', 'the last admin cannot be demoted');
select throws_ok($$select public.leave_organization(current_setting('test.org')::uuid)$$,
  'last_admin', 'the last admin cannot leave');
select lives_ok($$select public.set_organization_member_role(current_setting('test.org')::uuid, '22222222-2222-2222-2222-222222222222', 'admin')$$,
  'setting the last admin to admin again is allowed');
select throws_ok($$select public.remove_organization_member(current_setting('test.org')::uuid, '22222222-2222-2222-2222-222222222222')$$,
  'cannot_remove_self', 'an admin cannot remove themselves');
select throws_ok($$select public.remove_organization_member(current_setting('test.org')::uuid, '44444444-4444-4444-4444-444444444444')$$,
  'member_not_found', 'removing a non-member is reported');
select lives_ok($$select public.remove_organization_member(current_setting('test.org')::uuid, '77777777-7777-7777-7777-777777777777')$$,
  'an admin removes a member');
select is((select count(*)::int from public.organization_members where organization_id = current_setting('test.org')::uuid), 4,
  'the member is gone');
-- Promote B back, then A can leave.
select public.set_organization_member_role(current_setting('test.org')::uuid, '66666666-6666-6666-6666-666666666666', 'admin');
select lives_ok($$select public.leave_organization(current_setting('test.org')::uuid)$$, 'an admin leaves while another admin remains');
select is((select count(*)::int from public.organization_members where user_id = '22222222-2222-2222-2222-222222222222'
  and organization_id = current_setting('test.org')::uuid), 0, 'they are no longer a member');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select lives_ok($$select public.leave_organization(current_setting('test.org')::uuid)$$, 'a vet leaves');
-- Remaining: B admin, M vet.

-- Promotion when the last admin's account is deleted: the earliest remaining member becomes admin.
reset role;
update public.organization_members set created_at = '2020-01-01' where user_id = '55555555-5555-5555-5555-555555555555'
  and organization_id = current_setting('test.org')::uuid;
insert into public.organization_members (organization_id, user_id, role, created_at) values
  (current_setting('test.org')::uuid, '77777777-7777-7777-7777-777777777777', 'volunteer', '2021-01-01');
delete from auth.users where id = '66666666-6666-6666-6666-666666666666';
select is((select role from public.organization_members where user_id = '55555555-5555-5555-5555-555555555555'
  and organization_id = current_setting('test.org')::uuid), 'admin', 'the earliest member is promoted when the last admin is deleted');
select is((select role from public.organization_members where user_id = '77777777-7777-7777-7777-777777777777'
  and organization_id = current_setting('test.org')::uuid), 'volunteer', 'the others keep their role');
-- No promotion while another admin remains.
update public.organization_members set role = 'admin' where user_id = '77777777-7777-7777-7777-777777777777'
  and organization_id = current_setting('test.org')::uuid;
insert into auth.users (id, email) values ('88888888-8888-8888-8888-888888888888', 'extra@example.test');
insert into public.organization_members (organization_id, user_id, role) values
  (current_setting('test.org')::uuid, '88888888-8888-8888-8888-888888888888', 'vet');
delete from auth.users where id = '77777777-7777-7777-7777-777777777777';
select is((select role from public.organization_members where user_id = '88888888-8888-8888-8888-888888888888'
  and organization_id = current_setting('test.org')::uuid), 'vet', 'no promotion while an admin remains');

-- ---------------------------------------------------------------- donation link
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select lives_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, '  https://mpago.la/abc  ')$$,
  'an org admin sets the donation link');
select is((select donation_link from public.organizations where id = current_setting('test.org')::uuid), 'https://mpago.la/abc',
  'the link is trimmed and stored');
select set_config('request.jwt.claims', '{"sub":"88888888-8888-8888-8888-888888888888","role":"authenticated"}', true);
select is((select donation_link from public.organizations where id = current_setting('test.org')::uuid), 'https://mpago.la/abc',
  'any member reads the link');
select throws_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, 'alias.refugio')$$,
  'not_org_admin', 'a vet cannot set the link');
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select lives_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, 'alias.refugio')$$,
  'a bank alias is accepted');
select throws_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, repeat('a', 201))$$,
  'donation_link_too_long', 'a link longer than 200 characters is rejected');
select lives_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, repeat('a', 200))$$,
  'exactly 200 characters is accepted');
select lives_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, '   ')$$, 'a blank link clears it');
select is((select donation_link from public.organizations where id = current_setting('test.org')::uuid), null, 'the link is now null');
select lives_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, 'x')$$, 'set again');
select lives_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, null)$$, 'null clears it too');
select throws_ok($$update public.organizations set donation_link = 'https://evil.test'$$, '42501', null,
  'clients cannot write the table directly');
select throws_ok($$select public.set_organization_donation_link(current_setting('test.org2')::uuid, 'x')$$,
  'not_org_admin', 'an admin of another organization cannot set this link');

-- ---------------------------------------------------------------- MFA
reset role;
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '55555555-5555-5555-5555-555555555555', 'phone', 'totp', 'verified', now(), now());
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select public.create_organization_invite(current_setting('test.org')::uuid, 'vet')$$,
  'mfa_required', 'aal1: an admin with a second factor cannot create invites');
select throws_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, 'x')$$,
  'mfa_required', 'aal1: nor set the donation link');
select set_config('request.jwt.claims',
  '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$select public.create_organization_invite(current_setting('test.org')::uuid, 'vet')$$,
  'aal2: the same admin creates invites');

-- ---------------------------------------------------------------- storage limit
-- Platform admin sets the limit; nobody else can.
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select public.set_organization_storage_limit(current_setting('test.org')::uuid, 1000)$$,
  'not_platform_admin', 'an org admin cannot set the storage limit');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_storage_limit(current_setting('test.org')::uuid, 0)$$,
  'invalid_storage_limit', 'the limit must be positive');
select throws_ok($$select public.set_organization_storage_limit('00000000-0000-0000-0000-000000000000', 10)$$,
  'organization_not_found', 'an unknown organization is reported');
select lives_ok($$select public.set_organization_storage_limit(current_setting('test.org')::uuid, 1000)$$,
  'a platform admin sets the limit');
select is((select storage_limit_bytes from public.organizations where id = current_setting('test.org')::uuid), 1000::bigint,
  'the limit changed');

reset role;
insert into storage.buckets (id, name) values ('avatars', 'avatars');
insert into public.pets (id, name, species, organization_id, shelter_status) values
  ('a1111111-1111-1111-1111-111111111111', 'Firulais', 'dog', current_setting('test.org')::uuid, 'available'),
  ('a2222222-2222-2222-2222-222222222222', 'Michi', 'cat', current_setting('test.org')::uuid, 'available'),
  ('a3333333-3333-3333-3333-333333333333', 'Personal', 'dog', null, null);
insert into storage.objects (bucket_id, name, metadata) values
  ('documents', 'a1111111-1111-1111-1111-111111111111/a.pdf', '{"size": 600}');
select throws_ok($$insert into storage.objects (bucket_id, name, metadata)
  values ('documents', 'a2222222-2222-2222-2222-222222222222/b.pdf', '{"size": 500}')$$,
  '54000', 'organization_storage_full', 'an upload over the limit is rejected, counting every animal of the organization');
select lives_ok($$insert into storage.objects (bucket_id, name, metadata)
  values ('documents', 'a2222222-2222-2222-2222-222222222222/c.pdf', '{"size": 400}')$$,
  'an upload that reaches the limit exactly is accepted');
select is(public.organization_storage_bytes(current_setting('test.org')::uuid), 1000::bigint, 'the used bytes add up');
select lives_ok($$insert into storage.objects (bucket_id, name, metadata)
  values ('documents', 'a3333333-3333-3333-3333-333333333333/big.pdf', '{"size": 99999999999}')$$,
  'personal animals are never limited');
select lives_ok($$insert into storage.objects (bucket_id, name, metadata)
  values ('avatars', 'a1111111-1111-1111-1111-111111111111/big.png', '{"size": 99999999999}')$$,
  'other buckets are not limited');
select lives_ok($$insert into storage.objects (bucket_id, name, metadata)
  values ('documents', 'not-a-uuid/x.pdf', '{"size": 99999999999}')$$, 'folders that are not an animal are not limited');
select is(public.organization_storage_bytes(current_setting('test.org')::uuid), 1000::bigint,
  'only the organization''s documents count');

-- Used bytes: members and platform admins read them; others cannot.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal2"}', true);
select is(public.organization_storage_used(current_setting('test.org')::uuid), 1000::bigint, 'a member reads the used bytes');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is(public.organization_storage_used(current_setting('test.org')::uuid), 1000::bigint, 'a platform admin reads the used bytes');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok($$select public.organization_storage_used(current_setting('test.org')::uuid)$$,
  'not_organization_member', 'an outsider cannot read the used bytes');

-- Regression (verifier T5a): a non-canonical uuid folder (uppercase, braces), which storage RLS
-- resolves to the same pet with try_uuid, is refused for organization animals instead of escaping
-- the limit; the canonical folder is counted.
reset role;
insert into public.organizations (id, name, status, storage_limit_bytes) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'Case', 'approved', 1000);
insert into public.pets (id, name, species, organization_id, shelter_status) values
  ('cccccccc-0000-0000-0000-00000000000a', 'Case pet', 'dog', 'bbbbbbbb-0000-0000-0000-000000000001', 'available');
select throws_ok($$insert into storage.objects (bucket_id, name, metadata) values
  ('documents', 'CCCCCCCC-0000-0000-0000-00000000000A/b', '{"size":900}')$$,
  'invalid_storage_path', 'an uppercase uuid folder is refused for an organization animal');
select throws_ok($$insert into storage.objects (bucket_id, name, metadata) values
  ('documents', '{cccccccc-0000-0000-0000-00000000000a}/d', '{"size":900}')$$,
  'invalid_storage_path', 'a braced uuid folder is refused for an organization animal');
insert into storage.objects (bucket_id, name, metadata) values
  ('documents', 'cccccccc-0000-0000-0000-00000000000a/e', '{"size":900}');
select is(public.organization_storage_bytes('bbbbbbbb-0000-0000-0000-000000000001'), 900::bigint,
  'the canonical folder is counted');

select * from finish();
rollback;
