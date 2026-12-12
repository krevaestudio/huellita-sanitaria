-- Cross-pet integrity (0009_access_and_integrity.sql): records can only reference documents of
-- their own pet, even for a user who belongs to both pets (FK checks bypass RLS), and document
-- paths, pets and types are fixed.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(27);

insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'u@example.test');
insert into public.pets (id, name, species) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Pet B', 'cat');
insert into public.pet_members (pet_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'owner');
insert into public.documents (id, pet_id, title, storage_path, mime_type) values
  ('a0000000-0000-0000-0000-00000000000d', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Doc A',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/doc-a.pdf', 'application/pdf'),
  ('b0000000-0000-0000-0000-00000000000d', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Doc B',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/doc-b.pdf', 'application/pdf');
insert into public.medications (id, pet_id, name) values
  ('a0000000-0000-0000-0000-00000000000e', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Med A');
insert into public.study_orders (id, pet_id, title) values
  ('a0000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Order A');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- ---------------------------------------------------------------------------
-- Records pointing at another pet's document are rejected; same-pet references work
-- ---------------------------------------------------------------------------
select throws_ok(
  $$insert into public.lab_results (pet_id, document_id, sampled_on, analyte, value_numeric)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'b0000000-0000-0000-0000-00000000000d', '2026-01-01', 'ALT', 1)$$,
  '23503', null, 'lab result cannot reference another pet''s document');
select lives_ok(
  $$insert into public.lab_results (id, pet_id, document_id, sampled_on, analyte, value_numeric)
    values ('a0000000-0000-0000-0000-0000000000f1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            'a0000000-0000-0000-0000-00000000000d', '2026-01-01', 'ALT', 1)$$,
  'lab result can reference its own pet''s document');
select throws_ok(
  $$update public.lab_results set pet_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    where id = 'a0000000-0000-0000-0000-0000000000f1'$$,
  '23503', null, 'moving a lab result to another pet keeps the document check');
select throws_ok(
  $$insert into public.study_orders (pet_id, title, request_document_id)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x', 'b0000000-0000-0000-0000-00000000000d')$$,
  '23503', null, 'study order request document must belong to the pet');
select throws_ok(
  $$update public.study_orders set result_document_id = 'b0000000-0000-0000-0000-00000000000d'
    where id = 'a0000000-0000-0000-0000-0000000000a1'$$,
  '23503', null, 'study order result document must belong to the pet');
select lives_ok(
  $$update public.study_orders set result_document_id = 'a0000000-0000-0000-0000-00000000000d',
      request_document_id = 'a0000000-0000-0000-0000-00000000000d'
    where id = 'a0000000-0000-0000-0000-0000000000a1'$$,
  'study order can reference its own pet''s documents');
select throws_ok(
  $$insert into public.diagnoses (pet_id, name, source_document_id)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x', 'b0000000-0000-0000-0000-00000000000d')$$,
  '23503', null, 'diagnosis source document must belong to the pet');
select lives_ok(
  $$insert into public.diagnoses (id, pet_id, name, source_document_id)
    values ('a0000000-0000-0000-0000-0000000000c1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x',
            'a0000000-0000-0000-0000-00000000000d')$$,
  'diagnosis can reference its own pet''s document');
select throws_ok(
  $$insert into public.ai_analyses (pet_id, document_id, provider, response)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'b0000000-0000-0000-0000-00000000000d', 'claude', 'r')$$,
  '23503', null, 'AI analysis document must belong to the pet');
select lives_ok(
  $$insert into public.ai_analyses (pet_id, document_id, provider, response)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a0000000-0000-0000-0000-00000000000d', 'claude', 'r')$$,
  'AI analysis can reference its own pet''s document');
select throws_ok(
  $$insert into public.medication_regimens (medication_id, dose, starts_on, source_document_id)
    values ('a0000000-0000-0000-0000-00000000000e', '1', '2026-01-01', 'b0000000-0000-0000-0000-00000000000d')$$,
  '23503', 'cross_pet_reference', 'regimen source document must belong to the medication''s pet');
select lives_ok(
  $$insert into public.medication_regimens (medication_id, dose, starts_on, source_document_id)
    values ('a0000000-0000-0000-0000-00000000000e', '1', '2026-01-01', 'a0000000-0000-0000-0000-00000000000d')$$,
  'regimen can reference its own pet''s document');
select throws_ok(
  $$update public.medications set pet_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    where id = 'a0000000-0000-0000-0000-00000000000e'$$,
  '42501', 'pet_id_immutable', 'a medication cannot move to another pet');

-- ---------------------------------------------------------------------------
-- Documents: path under the pet folder, allowed types, immutable path/pet/type
-- ---------------------------------------------------------------------------
select throws_ok(
  $$insert into public.documents (pet_id, title, storage_path, mime_type)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/x.pdf', 'application/pdf')$$,
  '23514', null, 'a document path must start with its pet id');
select throws_ok(
  $$insert into public.documents (pet_id, title, storage_path, mime_type)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/x.html', 'text/html')$$,
  '23514', null, 'a document type must be in the bucket allowlist');
select lives_ok(
  $$insert into public.documents (pet_id, title, storage_path, mime_type)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/x.webp', 'image/webp')$$,
  'a valid document inserts');
select throws_ok(
  $$update public.documents set storage_path = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/other.pdf'
    where id = 'a0000000-0000-0000-0000-00000000000d'$$,
  '42501', 'document_file_immutable', 'a document path cannot change');
select throws_ok(
  $$update public.documents set pet_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    where id = 'a0000000-0000-0000-0000-00000000000d'$$,
  '42501', 'document_file_immutable', 'a document cannot move to another pet');
select throws_ok(
  $$update public.documents set mime_type = 'image/png' where id = 'a0000000-0000-0000-0000-00000000000d'$$,
  '42501', 'document_file_immutable', 'a document type cannot change');
select lives_ok(
  $$update public.documents set title = 'Renamed' where id = 'a0000000-0000-0000-0000-00000000000d'$$,
  'document metadata can still change');

-- ---------------------------------------------------------------------------
-- Deleting a document keeps the previous ON DELETE behavior
-- ---------------------------------------------------------------------------
select lives_ok($$delete from public.documents where id = 'a0000000-0000-0000-0000-00000000000d'$$,
  'a referenced document can be deleted');
select is_empty($$select 1 from public.lab_results where id = 'a0000000-0000-0000-0000-0000000000f1'$$,
  'its lab results are deleted with it');
select results_eq(
  $$select pet_id, source_document_id from public.diagnoses where id = 'a0000000-0000-0000-0000-0000000000c1'$$,
  $$values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, null::uuid)$$,
  'a diagnosis keeps its pet and loses only the document link');
select results_eq(
  $$select pet_id, request_document_id, result_document_id from public.study_orders
    where id = 'a0000000-0000-0000-0000-0000000000a1'$$,
  $$values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, null::uuid, null::uuid)$$,
  'a study order keeps its pet and loses only the document links');
select results_eq($$select count(*)::int from public.ai_analyses where document_id is null$$, $$values (1)$$,
  'an AI analysis keeps its row and loses only the document link');
select results_eq($$select count(*)::int from public.medication_regimens where source_document_id is null$$,
  $$values (1)$$, 'a regimen keeps its row and loses only the document link');

-- Deleting a whole pet cascades through the composite keys without conflicts.
insert into public.study_orders (pet_id, title, request_document_id)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Order B', 'b0000000-0000-0000-0000-00000000000d');
insert into public.diagnoses (pet_id, name, source_document_id)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Dx B', 'b0000000-0000-0000-0000-00000000000d');
insert into public.lab_results (pet_id, document_id, sampled_on, analyte, value_numeric)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b0000000-0000-0000-0000-00000000000d', '2026-01-01', 'ALT', 1);
select lives_ok($$delete from public.pets where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  'a pet with linked records and documents can be deleted');

select * from finish();
rollback;
