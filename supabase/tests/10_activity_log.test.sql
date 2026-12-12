-- Activity log (0011_activity_log.sql): triggers record creations, edits and deletions of each
-- pet's records; only the pet's owner reads them; nobody writes them directly.
-- O = owner of pet A, C = caregiver of pet A, X = owner of pet B.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(27);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'caregiver@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'outsider@example.test');
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Pet B', 'cat');
insert into public.pet_members (pet_id, user_id, role, display_name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'caregiver', 'Caro'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 'owner', null);

-- Setup by an admin (no session): entries carry no actor. Cleared so each check counts its own.
select is((select count(*)::int from public.activity_log where actor_id is null and pet_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1, 'admin changes are logged without an actor');
delete from public.activity_log;

-- ---------------------------------------------------------------------------
-- Schema and grants
-- ---------------------------------------------------------------------------
select has_table('public', 'activity_log', 'activity_log exists');
select ok((select relrowsecurity from pg_class where oid = 'public.activity_log'::regclass), 'RLS is enabled');
select ok(not has_table_privilege('authenticated', 'public.activity_log', 'insert'), 'members cannot insert entries');
select ok(not has_table_privilege('authenticated', 'public.activity_log', 'update'), 'members cannot update entries');
select ok(not has_table_privilege('authenticated', 'public.activity_log', 'delete'), 'members cannot delete entries');
select ok(not has_table_privilege('anon', 'public.activity_log', 'select'), 'anon cannot read entries');

-- ---------------------------------------------------------------------------
-- Caregiver C changes pet A's records
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

insert into public.documents (id, pet_id, title, storage_path, mime_type) values
  ('a0000000-0000-0000-0000-00000000000d', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Blood test',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/blood.pdf', 'application/pdf');
update public.documents set title = 'Blood test March' where id = 'a0000000-0000-0000-0000-00000000000d';
-- A no-op edit is not a change.
update public.documents set title = 'Blood test March' where id = 'a0000000-0000-0000-0000-00000000000d';
insert into public.lab_results (id, pet_id, document_id, sampled_on, analyte, value_numeric) values
  ('a0000000-0000-0000-0000-0000000000f1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'a0000000-0000-0000-0000-00000000000d', '2026-03-01', 'ALT', 42);
insert into public.medications (id, pet_id, name) values
  ('a0000000-0000-0000-0000-00000000000e', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Trilostane');
insert into public.medication_regimens (medication_id, dose, starts_on) values
  ('a0000000-0000-0000-0000-00000000000e', '1/4 tablet', '2026-03-01');
update public.pets set weight_kg = 7.5 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
-- Deleting the document cascades to its lab result; deleting the medication to its regimen.
delete from public.documents where id = 'a0000000-0000-0000-0000-00000000000d';
delete from public.medications where id = 'a0000000-0000-0000-0000-00000000000e';

select is_empty($$select 1 from public.activity_log$$, 'a caregiver cannot read the log');
select throws_ok(
  $$insert into public.activity_log (pet_id, action, entity_type, entity_id)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'deleted', 'document', gen_random_uuid())$$,
  '42501', null, 'a caregiver cannot forge entries');

-- ---------------------------------------------------------------------------
-- Outsider X (owner of another pet)
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select is_empty($$select 1 from public.activity_log where pet_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'an outsider cannot read another pet''s log');

-- ---------------------------------------------------------------------------
-- Owner O reads the log
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select results_eq(
  $$select action, entity_type, entity_label, actor_name from public.activity_log order by id$$,
  $$values
    ('created', 'document', 'Blood test', 'Caro'),
    ('updated', 'document', 'Blood test March', 'Caro'),
    ('created', 'lab_result', 'ALT (2026-03-01)', 'Caro'),
    ('created', 'medication', 'Trilostane', 'Caro'),
    ('created', 'medication_regimen', 'Trilostane', 'Caro'),
    ('updated', 'pet', 'Pet A', 'Caro'),
    ('deleted', 'document', 'Blood test March', 'Caro'),
    ('deleted', 'medication', 'Trilostane', 'Caro')$$,
  'the owner sees every change in order, with labels and the caregiver''s name; cascades and no-op edits are not logged');
select is((select count(distinct actor_id)::int from public.activity_log), 1, 'every entry names its actor');
select is((select actor_id from public.activity_log limit 1), '22222222-2222-2222-2222-222222222222'::uuid,
  'the actor is the caregiver');
select is((select entity_id from public.activity_log where action = 'deleted' and entity_type = 'document'),
  'a0000000-0000-0000-0000-00000000000d'::uuid, 'entries keep the id of the deleted item');

select is((select count(*)::int from public.activity_log), 8, 'the owner reads exactly these entries');
select throws_ok($$update public.activity_log set entity_label = 'x'$$, '42501', null, 'the owner cannot edit entries');
select throws_ok($$delete from public.activity_log$$, '42501', null, 'the owner cannot delete entries');

-- Without a display name, the account email identifies the actor.
insert into public.study_orders (id, pet_id, title) values
  ('a0000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Thyroid panel');
select is((select actor_name from public.activity_log where entity_type = 'study_order'), 'owner@example.test',
  'the email names an actor without a display name');

-- Other tracked tables.
insert into public.diagnoses (id, pet_id, name) values
  ('a0000000-0000-0000-0000-0000000000d1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Cushing');
select is((select entity_label from public.activity_log where entity_type = 'diagnosis'), 'Cushing', 'diagnoses are logged');
insert into public.ai_analyses (pet_id, provider, model, response) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (enum_range(null::public.ai_provider))[1], 'some-model', 'ok');
select is((select entity_label from public.activity_log where entity_type = 'ai_analysis'), 'some-model',
  'AI analyses are logged');
update public.study_orders set status = 'cancelled' where id = 'a0000000-0000-0000-0000-0000000000a1';
select is((select count(*)::int from public.activity_log where entity_type = 'study_order' and action = 'updated'), 1,
  'study order edits are logged');

-- Deleting a linked document clears the order's link (set null): only the document's entry is added.
insert into public.documents (id, pet_id, title, storage_path, mime_type) values
  ('a0000000-0000-0000-0000-0000000000d2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Order form',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/order.pdf', 'application/pdf');
update public.study_orders set request_document_id = 'a0000000-0000-0000-0000-0000000000d2'
  where id = 'a0000000-0000-0000-0000-0000000000a1';
delete from public.documents where id = 'a0000000-0000-0000-0000-0000000000d2';
select results_eq(
  $$select action, entity_type from public.activity_log where id > (
      select max(id) from public.activity_log where entity_type = 'study_order' and action = 'updated') - 1
    order by id$$,
  $$values ('updated', 'study_order'), ('deleted', 'document')$$,
  'links cleared by a document deletion are not logged as edits');

-- Pet B's owner sees only pet B's entries (none yet).
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
update public.pets set notes = 'calm' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select results_eq($$select pet_id, action, entity_type from public.activity_log$$,
  $$values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid, 'updated', 'pet')$$,
  'each owner reads only their pet''s log');

-- Deleting an account clears its authorship links (set null): that is not an edit.
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email) values ('55555555-5555-5555-5555-555555555555', 'gone@example.test');
insert into public.documents (id, pet_id, title, storage_path, mime_type, uploaded_by) values
  ('b0000000-0000-0000-0000-00000000000d', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Vaccines',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/vaccines.pdf', 'application/pdf', '55555555-5555-5555-5555-555555555555');
insert into public.ai_analyses (pet_id, provider, response, created_by) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', (enum_range(null::public.ai_provider))[1], 'ok',
   '55555555-5555-5555-5555-555555555555');
delete from public.activity_log where pet_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and actor_id is null;
delete from auth.users where id = '55555555-5555-5555-5555-555555555555';
select is((select count(*)::int from public.activity_log where pet_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and actor_id is null),
  0, 'deleting an account does not log its documents and analyses as edited');
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- ---------------------------------------------------------------------------
-- Deleting the pet still works and removes its log
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok($$delete from public.pets where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'the owner can delete a pet with records and a log');
reset role;
select is((select count(*)::int from public.activity_log where pet_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0,
  'the deleted pet''s log is gone');
select is((select count(*)::int from public.activity_log where pet_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 1,
  'other pets'' logs are kept');

select * from finish();
rollback;
