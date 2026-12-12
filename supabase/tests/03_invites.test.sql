-- create_pet_invite / accept_pet_invite RPCs.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(19);

-- A owns the pet; B and C are not members yet.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'c@example.test');
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog');
insert into public.pet_members (pet_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner');

-- Fixed-token invites for the accept cases.
insert into public.pet_invites (pet_id, token, created_by, created_at, expires_at, accepted_by, accepted_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'tok-valid', '11111111-1111-1111-1111-111111111111',
   now(), now() + interval '7 days', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'tok-for-member', '11111111-1111-1111-1111-111111111111',
   now(), now() + interval '7 days', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'tok-expired', '11111111-1111-1111-1111-111111111111',
   now() - interval '8 days', now() - interval '1 day', null, null);

-- ---------------------------------------------------------------------------
-- Anon cannot call either RPC
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.create_pet_invite('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  '42501', null, 'anon cannot create invites');
select throws_ok($$select public.accept_pet_invite('tok-valid')$$, '42501', null,
  'anon cannot accept invites');

-- ---------------------------------------------------------------------------
-- Creating invites
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok($$select public.create_pet_invite('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  '42501', 'not_a_member', 'a non-member cannot create an invite');

select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select matches(public.create_pet_invite('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), '^[0-9a-f]{64}$',
  'the owner creates an invite and gets a 64-hex token');
select results_eq(
  $$select count(*)::int from public.pet_invites
    where created_by = '11111111-1111-1111-1111-111111111111' and expires_at > now()$$,
  $$values (3)$$, 'the owner sees the pet invites, including the new one');

-- An existing member accepting an invite gets the pet id back without consuming it.
select is(public.accept_pet_invite('tok-for-member'), 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  'an existing member accepting returns the pet id');
select is_empty($$select 1 from public.pet_invites where token = 'tok-for-member' and accepted_at is not null$$,
  'the invite is not consumed by an existing member');

-- ---------------------------------------------------------------------------
-- B accepts a valid invite
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is(public.accept_pet_invite('tok-valid'), 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  'accepting a valid invite returns the pet id');
select results_eq($$select name from public.pets$$, $$values ('Pet A')$$,
  'after accepting, B can see the pet');
select is_empty($$select 1 from public.pet_invites$$, 'B, a caregiver, cannot read the invite tokens');
select is(public.accept_pet_invite('tok-valid'), 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  'accepting the same invite again as the new member returns the pet id');
select results_eq(
  $$select count(*)::int from public.pet_members where user_id = '22222222-2222-2222-2222-222222222222'$$,
  $$values (1)$$, 'B is a member exactly once');

-- ---------------------------------------------------------------------------
-- C: used, expired and unknown tokens
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.accept_pet_invite('tok-valid')$$, '22023', 'invite_used',
  'a used invite cannot be accepted by someone else');
select throws_ok($$select public.accept_pet_invite('tok-expired')$$, '22023', 'invite_expired',
  'an expired invite cannot be accepted');
select throws_ok($$select public.accept_pet_invite('no-such-token')$$, 'P0002', 'invite_not_found',
  'an unknown token is rejected');
select is_empty($$select 1 from public.pets$$, 'C did not become a member');

-- No user id at all
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select public.accept_pet_invite('tok-for-member')$$, '28000', 'not_authenticated',
  'accept requires a user id');

reset role;
select results_eq(
  $$select accepted_by from public.pet_invites where token = 'tok-valid'$$,
  $$values ('22222222-2222-2222-2222-222222222222'::uuid)$$, 'the invite is marked as used by B');
select results_eq(
  $$select count(*)::int from public.pet_members where pet_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  $$values (2)$$, 'the pet has exactly A and B as members');

select * from finish();
rollback;
