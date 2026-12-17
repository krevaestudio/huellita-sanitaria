-- Public profile of an organization (0025_organization_profiles.sql): only admins write it, nobody
-- outside the team reads it until it is published, and the public function shows nothing else.
-- A = org admin, V = vet of the same organization, O = admin of another organization.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(64);

insert into auth.users (id, email) values
  ('22222222-2222-2222-2222-222222222222', 'org-admin@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'vet@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'other-admin@example.test');

-- Anon reads only through the public function.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.organization_profiles$$, '42501', null, 'anon cannot read the profiles table');
select throws_ok($$select public.set_organization_profile('00000000-0000-0000-0000-000000000000', 'x', null, null, null, null)$$,
  '42501', null, 'anon cannot write a profile');
select throws_ok($$select public.set_organization_profile_published('00000000-0000-0000-0000-000000000000', true)$$,
  '42501', null, 'anon cannot publish a profile');
select throws_ok($$select public.set_organization_banner('00000000-0000-0000-0000-000000000000', null)$$,
  '42501', null, 'anon cannot set a banner');
select throws_ok($$select public.can_upload_organization_banner('x')$$, '42501', null, 'anon cannot call the upload check');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('test.org', public.create_organization('Refugio Patitas')::text, true);
select throws_ok($$select public.set_organization_profile(current_setting('test.org')::uuid, 'patitas', null, null, null, null)$$,
  'organization_not_approved', 'a pending organization cannot take an address');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select set_config('test.org2', public.create_organization('Otro Refugio')::text, true);
reset role;
insert into public.organization_members (organization_id, user_id, role) values
  (current_setting('test.org')::uuid, '33333333-3333-3333-3333-333333333333', 'vet');
update public.organizations set status = 'approved'
where id in (current_setting('test.org')::uuid, current_setting('test.org2')::uuid);
set local role authenticated;

-- ---------------------------------------------------------------- who writes
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_profile(current_setting('test.org')::uuid, 'patitas', null, null, null, null)$$,
  'not_org_admin', 'a vet cannot write the profile');
select throws_ok($$select public.set_organization_profile_published(current_setting('test.org')::uuid, true)$$,
  'not_org_admin', 'a vet cannot publish the profile');
select throws_ok($$select public.set_organization_banner(current_setting('test.org')::uuid, null)$$,
  'not_org_admin', 'a vet cannot change the banner');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_profile(current_setting('test.org')::uuid, 'patitas', null, null, null, null)$$,
  'not_org_admin', 'the admin of another organization cannot write the profile');

-- ---------------------------------------------------------------- values
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_profile_published(current_setting('test.org')::uuid, true)$$,
  'slug_required', 'a page without an address cannot be published');
select throws_ok(format($$select public.set_organization_profile(current_setting('test.org')::uuid, %L, null, null, null, null)$$, v), 'invalid_slug', v || ' is not an address')
from unnest(array['', 'ab', 'con espacio', '-patitas', 'patitas-', 'pati--tas', 'ñandú', repeat('a', 41)]) v;
select throws_ok($$select public.set_organization_profile(current_setting('test.org')::uuid, 'admin', null, null, null, null)$$,
  'slug_taken', 'a reserved address answers like a taken one');
select throws_ok(format($$select public.set_organization_profile(current_setting('test.org')::uuid, 'patitas', %L, null, null, null)$$, repeat('a', 601)),
  'description_too_long', 'a description has up to 600 characters');
select throws_ok(format($$select public.set_organization_profile(current_setting('test.org')::uuid, 'patitas', null, %L, null, null)$$, v),
  'invalid_whatsapp', v || ' is not a WhatsApp number')
from unnest(array['341 555 0142', '+54 9 341', '+54 9 341 555 0142 int 3', '+1234567890123456']) v;
select throws_ok(format($$select public.set_organization_profile(current_setting('test.org')::uuid, 'patitas', null, null, %L, null)$$, v),
  'invalid_instagram', v || ' is not an Instagram user')
from unnest(array['https://instagram.com/x', 'con espacio', repeat('a', 31)]) v;
select throws_ok(format($$select public.set_organization_profile(current_setting('test.org')::uuid, 'patitas', null, null, null, %L)$$, repeat('a', 201)),
  'address_too_long', 'an address has up to 200 characters');

select lives_ok($$select public.set_organization_profile(current_setting('test.org')::uuid, ' Patitas ', ' Rescatamos perros. ', '+54 9 341 555-0142', 'Patitas.Rosario', ' Bv. Seguí 4200 ')$$,
  'an admin writes the profile');
select results_eq($$select slug, description, whatsapp, instagram, address, banner_path, published from public.organization_profiles$$,
  $$values ('patitas', 'Rescatamos perros.', '+54 9 341 555-0142', 'patitas.rosario', 'Bv. Seguí 4200', null::text, false)$$,
  'values are trimmed, the address and the user are lower case, and the page starts unpublished');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok($$select public.set_organization_profile(current_setting('test.org2')::uuid, 'PATITAS', null, null, null, null)$$,
  'slug_taken', 'two organizations cannot share an address');
select is_empty($$select 1 from public.organization_profiles$$, 'another organization does not read the profile');

-- ---------------------------------------------------------------- publishing
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is_empty($$select * from public.get_organization_profile('patitas')$$, 'an unpublished page is not public');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select isnt_empty($$select 1 from public.organization_profiles$$, 'the team reads its unpublished profile');
select throws_ok($$update public.organization_profiles set published = true$$, '42501', null, 'clients cannot update the table');
select throws_ok($$insert into public.organization_profiles (organization_id) values (current_setting('test.org2')::uuid)$$, '42501', null,
  'clients cannot insert into the table');
select throws_ok($$delete from public.organization_profiles$$, '42501', null, 'clients cannot delete from the table');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select lives_ok($$select public.set_organization_donation_link(current_setting('test.org')::uuid, 'patitas.dona')$$, 'the admin sets the donation link');
select lives_ok($$select public.set_organization_profile_published(current_setting('test.org')::uuid, true)$$, 'the admin publishes the page');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select results_eq($$select to_jsonb(p) from public.get_organization_profile('patitas') p$$,
  $$values ('{"name": "Refugio Patitas", "description": "Rescatamos perros.", "whatsapp": "+54 9 341 555-0142", "instagram": "patitas.rosario", "address": "Bv. Seguí 4200", "donation_link": "patitas.dona", "banner_path": null}'::jsonb)$$,
  'anyone reads the published page, and only these fields');
select is_empty($$select * from public.get_organization_profile('otro')$$, 'an unknown address shows nothing');
select throws_ok($$select * from public.organizations$$, '42501', null, 'anon still cannot read organizations');

-- Saving again keeps the page published; taking it down hides it.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select lives_ok($$select public.set_organization_profile(current_setting('test.org')::uuid, 'patitas-rosario', null, '', ' ', null)$$, 'the admin changes the address');
select results_eq($$select slug, whatsapp, instagram, published from public.organization_profiles$$,
  $$values ('patitas-rosario', null::text, null::text, true)$$, 'blank values are cleared and the page stays published');
select is_empty($$select * from public.get_organization_profile('patitas')$$, 'the old address stops working');
reset role;
update public.organizations set status = 'rejected' where id = current_setting('test.org')::uuid;
select is_empty($$select * from public.get_organization_profile('patitas-rosario')$$, 'rejecting the organization takes the page down');
update public.organizations set status = 'approved' where id = current_setting('test.org')::uuid;
set local role authenticated;
select lives_ok($$select public.set_organization_profile_published(current_setting('test.org')::uuid, false)$$, 'the admin takes the page down');
select is_empty($$select * from public.get_organization_profile('patitas-rosario')$$, 'the page is no longer public');

-- ---------------------------------------------------------------- banner
reset role;
select results_eq($$select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'organization-banners'$$,
  $$values (true, 2097152::bigint, array['image/jpeg', 'image/png', 'image/webp'])$$, 'banners are public images of up to 2 MB');
set local role authenticated;
select set_config('test.banner', current_setting('test.org') || '/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg', true);
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok($$insert into storage.objects (bucket_id, name) values ('organization-banners', current_setting('test.banner'))$$, '42501', null,
  'a vet cannot upload a banner');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok($$insert into storage.objects (bucket_id, name) values ('organization-banners', current_setting('test.banner'))$$, '42501', null,
  'the admin of another organization cannot upload a banner here');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok($$insert into storage.objects (bucket_id, name) values ('organization-banners', current_setting('test.org') || '/page.html')$$, '42501', null,
  'a banner has an image name');
select throws_ok($$select public.set_organization_banner(current_setting('test.org')::uuid, current_setting('test.banner'))$$, 'banner_not_found',
  'a banner must be uploaded first');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('organization-banners', current_setting('test.banner'))$$, 'an admin uploads a banner');
select is(public.set_organization_banner(current_setting('test.org')::uuid, current_setting('test.banner')), null, 'the first banner replaces nothing');
select is(public.set_organization_banner(current_setting('test.org')::uuid, null), current_setting('test.banner'), 'clearing the banner returns the file to delete');
insert into storage.objects (bucket_id, name)
select 'organization-banners', current_setting('test.org') || '/' || gen_random_uuid() || '.png' from generate_series(1, 4);
select throws_ok($$insert into storage.objects (bucket_id, name) values ('organization-banners', current_setting('test.org') || '/' || gen_random_uuid() || '.png')$$,
  '42501', null, 'an organization keeps up to 5 banner files');

-- Replacing and cleaning up banners depends on reading and deleting them. Storage only deletes rows
-- with this setting on; the policies still apply.
select set_config('storage.allow_delete_query', 'true', true);
prepare banner_files as select 1 from storage.objects where bucket_id = 'organization-banners';
prepare delete_banner_files as delete from storage.objects where bucket_id = 'organization-banners' returning 1;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select is_empty('banner_files', 'a vet does not list the banner files');
select is_empty('delete_banner_files', 'a vet does not delete the banner files');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select is_empty('banner_files', 'the admin of another organization does not list the banner files');
select is_empty('delete_banner_files', 'the admin of another organization does not delete the banner files');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select results_eq('banner_files', 'select 1 from generate_series(1, 5)', 'an admin lists the five files');
select results_eq('delete_banner_files', 'select 1 from generate_series(1, 5)', 'an admin deletes them');

select * from finish();
rollback;
