-- Storage objects in the documents bucket cannot be overwritten (0010_storage_no_overwrite.sql):
-- members can insert, read and delete objects under their pet's folder, never update them.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(4);

insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'u@example.test');
insert into public.pets (id, name, species) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pet A', 'dog');
insert into public.pet_members (pet_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner');
insert into storage.objects (bucket_id, name, metadata) values
  ('documents', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/doc.pdf', '{"mimetype":"application/pdf"}');

select is_empty(
  $$select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'members update documents'$$,
  'the storage update policy is gone');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select results_eq(
  $$select count(*)::int from storage.objects where bucket_id = 'documents'$$, $$values (1)$$,
  'the member can still read the object');
select is_empty(
  $$update storage.objects set metadata = '{"mimetype":"text/html"}'
    where bucket_id = 'documents' and name = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/doc.pdf'
    returning 1$$,
  'a member cannot update an object in the documents bucket');
-- Storage upserts (upload with upsert: true) need this same UPDATE permission, so they fail too.

reset role;
select results_eq(
  $$select metadata->>'mimetype' from storage.objects
    where bucket_id = 'documents' and name = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/doc.pdf'$$,
  $$values ('application/pdf')$$, 'the object is unchanged');

select * from finish();
rollback;
