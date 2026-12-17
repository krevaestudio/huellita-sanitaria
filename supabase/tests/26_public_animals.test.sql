-- Animals on an organization's public page (0026_public_animals.sql): only an organization's animal
-- can have a photo or appear, its team decides, and the public function shows nothing else.
-- A = org admin, V = volunteer of the same organization, O = owner of a personal pet, outside it.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(54);

insert into auth.users (id, email) values
  ('22222222-2222-2222-2222-222222222222', 'org-admin@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'volunteer@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'owner@example.test');
insert into public.organizations (id, name, status) values ('bbbbbbbb-0000-4000-8000-000000000001', 'Refugio Patitas', 'approved');
insert into public.organization_members (organization_id, user_id, role) values
  ('bbbbbbbb-0000-4000-8000-000000000001', '22222222-2222-2222-2222-222222222222', 'admin'),
  ('bbbbbbbb-0000-4000-8000-000000000001', '33333333-3333-3333-3333-333333333333', 'volunteer');
insert into public.organization_profiles (organization_id, slug, published) values ('bbbbbbbb-0000-4000-8000-000000000001', 'patitas', true);
insert into public.pets (id, name, species, breed, sex, birth_date, weight_kg, notes, microchip, organization_id, shelter_status, intake_date) values
  ('cccccccc-0000-4000-8000-000000000001', 'Kira', 'dog', 'Mestiza', 'female', current_date - interval '2 years 3 months', 18, 'Nota privada', '985112000123456', 'bbbbbbbb-0000-4000-8000-000000000001', 'available', '2026-05-01'),
  ('cccccccc-0000-4000-8000-000000000002', 'Milo', 'cat', null, null, null, null, null, null, 'bbbbbbbb-0000-4000-8000-000000000001', 'foster', null);
insert into public.pets (id, name, species) values ('cccccccc-0000-4000-8000-000000000003', 'Personal', 'dog');
insert into public.pet_members (pet_id, user_id, role) values ('cccccccc-0000-4000-8000-000000000003', '44444444-4444-4444-4444-444444444444', 'owner');

-- ---------------------------------------------------------------- anonymous
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.pet_listings$$, '42501', null, 'anon cannot read the listings table');
select throws_ok($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000001', null, true)$$, '42501', null, 'anon cannot show an animal');
select throws_ok($$select public.set_pet_photo('cccccccc-0000-4000-8000-000000000001', null)$$, '42501', null, 'anon cannot change a photo');
select throws_ok($$select public.can_upload_animal_photo('x')$$, '42501', null, 'anon cannot call the upload check');
select is_empty($$select * from public.get_organization_animals('patitas')$$, 'animals do not appear by themselves');

-- ---------------------------------------------------------------- who writes
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000001', null, true)$$, 'not_a_member', 'a stranger cannot show an animal');
select throws_ok($$select public.set_pet_photo('cccccccc-0000-4000-8000-000000000001', null)$$, 'not_a_member', 'a stranger cannot change its photo');
select throws_ok($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000003', 'Hola', true)$$, 'not_organization_animal', 'a personal pet cannot appear');
select throws_ok($$select public.set_pet_photo('cccccccc-0000-4000-8000-000000000003', null)$$, 'not_organization_animal', 'a personal pet has no photo');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('animal-photos', 'cccccccc-0000-4000-8000-000000000003/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg')$$,
  '42501', null, 'the owner of a personal pet cannot upload a photo');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('animal-photos', 'cccccccc-0000-4000-8000-000000000001/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg')$$,
  '42501', null, 'a stranger cannot upload a photo of an organization animal');
select throws_ok($$select public.set_pet_listing(gen_random_uuid(), null, true)$$, 'not_a_member', 'an unknown animal answers like a foreign one');

select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok(format($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000001', %L, true)$$, repeat('a', 301)),
  'listing_description_too_long', 'the public text has up to 300 characters');
select lives_ok($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000001', '  Juguetona y sociable. ', false)$$, 'a volunteer writes the text without showing the animal');
select results_eq($$select description, photo_path, published_at is null from public.pet_listings$$, $$values ('Juguetona y sociable.', null::text, true)$$,
  'the text is trimmed and the animal stays hidden');
select throws_ok($$update public.pet_listings set published_at = now()$$, '42501', null, 'clients cannot update the table');
select throws_ok($$insert into public.pet_listings (pet_id) values ('cccccccc-0000-4000-8000-000000000002')$$, '42501', null, 'clients cannot insert into the table');
select throws_ok($$delete from public.pet_listings$$, '42501', null, 'clients cannot delete from the table');

-- ---------------------------------------------------------------- photo
select set_config('test.photo', 'cccccccc-0000-4000-8000-000000000001/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg', true);
select throws_ok($$select public.set_pet_photo('cccccccc-0000-4000-8000-000000000001', current_setting('test.photo'))$$, 'photo_not_found', 'a photo must be uploaded first');
select throws_ok(format($$insert into storage.objects (bucket_id, name) values ('animal-photos', %L)$$, name), '42501', null, name || ' is not a photo name')
from (values ('cccccccc-0000-4000-8000-000000000001/page.html'), ('cccccccc-0000-4000-8000-000000000001/x/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg'),
             ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg')) v (name);
select throws_ok($$insert into storage.objects (bucket_id, name) values ('animal-photos', 'CCCCCCCC-0000-4000-8000-000000000001/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg')$$,
  'invalid_storage_path', 'a folder the storage limit would not count is rejected');
select lives_ok($$insert into storage.objects (bucket_id, name, metadata) values ('animal-photos', current_setting('test.photo'), '{"size": 400}')$$, 'a volunteer uploads a photo');
select is(public.set_pet_photo('cccccccc-0000-4000-8000-000000000001', current_setting('test.photo')), null, 'the first photo replaces nothing');
select throws_ok($$select public.set_pet_photo('cccccccc-0000-4000-8000-000000000002', current_setting('test.photo'))$$, 'photo_not_found', 'an animal cannot use the photo of another');
select is(public.organization_storage_used('bbbbbbbb-0000-4000-8000-000000000001'), 400::bigint, 'photos count in the storage used');
reset role;
update public.organizations set storage_limit_bytes = 1048576 where id = 'bbbbbbbb-0000-4000-8000-000000000001';
set local role authenticated;
select throws_ok($$insert into storage.objects (bucket_id, name, metadata) values ('animal-photos', 'cccccccc-0000-4000-8000-000000000002/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg', '{"size": 1048576}')$$,
  '54000', 'organization_storage_full', 'a photo over the storage limit is rejected');
insert into storage.objects (bucket_id, name) select 'animal-photos', 'cccccccc-0000-4000-8000-000000000001/' || gen_random_uuid() || '.jpg' from generate_series(1, 2);
select throws_ok($$insert into storage.objects (bucket_id, name) values ('animal-photos', 'cccccccc-0000-4000-8000-000000000001/' || gen_random_uuid() || '.jpg')$$,
  '42501', null, 'an animal keeps up to 3 files');

-- ---------------------------------------------------------------- what anyone sees
select lives_ok($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000001', 'Juguetona y sociable.', true)$$, 'a volunteer shows the animal');
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select results_eq($$select to_jsonb(a) from public.get_organization_animals('patitas') a$$,
  $$values ('{"name": "Kira", "species": "dog", "breed": "Mestiza", "sex": "female", "age_months": 27, "weight_kg": 18.00, "shelter_status": "available", "description": "Juguetona y sociable.", "photo_path": "cccccccc-0000-4000-8000-000000000001/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg"}'::jsonb)$$,
  'anyone sees the chosen animal, and only these fields');
select is_empty($$select * from public.pets$$, 'anon still cannot read the animals');
select is_empty($$select * from public.get_organization_animals('otro')$$, 'an unknown address shows nothing');

reset role;
create function pg_temp.shown() returns text language sql as
  $$select coalesce(string_agg(name, ', '), '') from public.get_organization_animals('patitas')$$;
update public.organization_profiles set published = false;
select is(pg_temp.shown(), '', 'an unpublished page shows no animals');
update public.organization_profiles set published = true;
update public.organizations set status = 'rejected' where id = 'bbbbbbbb-0000-4000-8000-000000000001';
select is(pg_temp.shown(), '', 'a rejected organization shows no animals');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000001', null, true)$$, 'organization_not_approved', 'a rejected organization cannot show an animal');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('animal-photos', 'cccccccc-0000-4000-8000-000000000002/' || gen_random_uuid() || '.jpg')$$,
  '42501', null, 'nor upload a photo');
select lives_ok($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000001', 'Juguetona y sociable.', false)$$, 'but it can hide one');
reset role;
update public.organizations set status = 'approved' where id = 'bbbbbbbb-0000-4000-8000-000000000001';
select is(pg_temp.shown(), '', 'a hidden animal is not shown');
set local role authenticated;
select lives_ok($$select public.set_pet_listing(id, null, true) from public.pets$$, 'both animals are shown');
reset role;
select is((select count(*) from public.get_organization_animals('patitas')), 2::bigint, 'animals in a foster home appear too');
update public.pets set shelter_status = 'adopted' where name = 'Milo';
select is(pg_temp.shown(), 'Kira', 'an animal marked as adopted does not appear');
update public.pets set birth_date = current_date + 10 where name = 'Kira';
select is((select age_months from public.get_organization_animals('patitas')), null, 'a birth date in the future gives no age');

-- ---------------------------------------------------------------- files: who reads and deletes them
prepare photo_files as select 1 from storage.objects where bucket_id = 'animal-photos';
prepare delete_photo_files as delete from storage.objects where bucket_id = 'animal-photos' returning 1;
select set_config('storage.allow_delete_query', 'true', true);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select is_empty('photo_files', 'a stranger does not list the photos');
select is_empty('delete_photo_files', 'a stranger does not delete the photos');
select is_empty($$select 1 from public.pet_listings$$, 'a stranger does not read the listings');

-- ---------------------------------------------------------------- adoption
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('test.token', public.create_adoption_invite('cccccccc-0000-4000-8000-000000000001'), true);
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select lives_ok($$select public.accept_adoption(current_setting('test.token'))$$, 'the animal is adopted');
select is_empty($$select 1 from public.pet_listings$$, 'the adopter gets no public listing');
select is(pg_temp.shown(), '', 'an adopted animal leaves the page');
select throws_ok($$select public.set_pet_listing('cccccccc-0000-4000-8000-000000000001', null, true)$$, 'not_organization_animal', 'the adopter cannot show it');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('animal-photos', 'cccccccc-0000-4000-8000-000000000001/' || gen_random_uuid() || '.jpg')$$,
  '42501', null, 'nor upload a photo');
select results_eq('delete_photo_files', 'select 1 from generate_series(1, 3)', 'the adopter deletes its photos');
reset role;
select results_eq($$select pet_id from public.pet_listings$$, $$values ('cccccccc-0000-4000-8000-000000000002'::uuid)$$, 'only the adopted animal lost its listing');

-- ---------------------------------------------------------------- bucket
select results_eq($$select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'animal-photos'$$,
  $$values (true, 524288::bigint, array['image/jpeg'])$$, 'photos are public JPEG files of up to 512 KB');

select * from finish();
rollback;
