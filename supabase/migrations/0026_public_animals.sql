-- Animals on the public page of an organization (0025): its team chooses which ones appear, with a
-- photo and a short text. Only an organization's animal can have them, never a personal pet.
--   * pet_listings  one row per animal somebody prepared for the page
--   * get_organization_animals  what anyone can read, and only of a published page
--   * bucket animal-photos  small public images; they count in the organization's storage limit
-- Any member of the team writes them, like the rest of the animal's record (0016).

create table public.pet_listings (
  pet_id uuid primary key references public.pets (id) on delete cascade,
  -- Written for the public; pets.notes stays private.
  description text check (length(description) between 1 and 300 and description = btrim(description)),
  -- Object in the animal-photos bucket. Null: the app shows the icon of the species.
  photo_path text,
  -- Since when it appears on the page. Null: it does not.
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.pet_listings enable row level security;
revoke all on table public.pet_listings from anon, authenticated;
grant select on table public.pet_listings to authenticated;
create policy pet_listings_read on public.pet_listings
  for select to authenticated using (public.is_pet_member(pet_id));

-- An adopted animal becomes a personal pet (0022), which has no listing. The app deletes its files.
create or replace function public.delete_pet_listing()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.pet_listings where pet_id = new.id;
  return null;
end;
$$;
create trigger delete_pet_listing after update of organization_id on public.pets
  for each row when (new.organization_id is null and old.organization_id is not null)
  execute function public.delete_pet_listing();

-- Raises unless the caller belongs to the organization of this animal, and returns that
-- organization. The lock waits for an adoption in progress. Errors: not_a_member,
-- not_organization_animal.
create or replace function public.require_organization_animal(p_pet uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  org uuid;
begin
  perform public.require_mfa();
  select p.organization_id into org from public.pets p where p.id = p_pet for key share;
  if not public.is_pet_member(p_pet) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  if org is null then
    raise exception 'not_organization_animal' using errcode = '22023';
  end if;
  return org;
end;
$$;

-- Saves the public text (blank clears it) and whether the animal appears. Hiding one never depends
-- on the approval. Errors: listing_description_too_long, organization_not_approved.
create or replace function public.set_pet_listing(p_pet uuid, p_description text, p_published boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  org uuid := public.require_organization_animal(p_pet);
  new_description text := nullif(btrim(p_description), '');
  shown boolean := coalesce(p_published, false);
begin
  if length(new_description) > 300 then
    raise exception 'listing_description_too_long' using errcode = '22023';
  end if;
  if shown and not exists (select 1 from public.organizations o where o.id = org and o.status = 'approved') then
    raise exception 'organization_not_approved' using errcode = '42501';
  end if;
  insert into public.pet_listings as l (pet_id, description, published_at)
  values (p_pet, new_description, case when shown then now() end)
  on conflict (pet_id) do update
  set description = excluded.description,
      -- Saving again keeps its place on the page.
      published_at = case when shown then coalesce(l.published_at, now()) end,
      updated_at = now();
end;
$$;

-- ---------------------------------------------------------------------------
-- Photo
-- ---------------------------------------------------------------------------
-- Public bucket: the page has no session. The app sends a small JPEG; the limit stops anything else.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('animal-photos', 'animal-photos', true, 524288, array['image/jpeg'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- '<pet id>/<random uuid>.jpg', for an animal of the caller's approved organization, with up to
-- 3 files: the photo, the one that replaces it and one left by an interrupted upload.
create or replace function public.can_upload_animal_photo(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$'
    and public.is_pet_member(public.try_uuid(split_part(p_name, '/', 1)))
    and exists (
      select 1 from public.pets p
      join public.organizations o on o.id = p.organization_id
      where p.id = public.try_uuid(split_part(p_name, '/', 1)) and o.status = 'approved'
    )
    and (
      select count(*) from storage.objects f
      where f.bucket_id = 'animal-photos' and f.name like split_part(p_name, '/', 1) || '/%'
    ) < 3;
$$;

create policy "team uploads animal photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'animal-photos' and public.can_upload_animal_photo(name));
-- Reading is needed to delete. Whoever adopted the animal can too: its files go with it.
create policy "members read animal photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'animal-photos' and public.is_pet_member(public.try_uuid((storage.foldername(name))[1])));
create policy "members delete animal photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'animal-photos' and public.is_pet_member(public.try_uuid((storage.foldername(name))[1])));

-- Uses an uploaded file as the photo (null: none) and returns the path of the one it replaces, for
-- the app to delete. Error: photo_not_found.
create or replace function public.set_pet_photo(p_pet uuid, p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_path text;
begin
  perform public.require_organization_animal(p_pet);
  if p_path is not null and (split_part(p_path, '/', 1) <> p_pet::text or not exists (
    select 1 from storage.objects f where f.bucket_id = 'animal-photos' and f.name = p_path
  )) then
    raise exception 'photo_not_found' using errcode = '22023';
  end if;
  insert into public.pet_listings (pet_id) values (p_pet) on conflict (pet_id) do nothing;
  select photo_path into old_path from public.pet_listings where pet_id = p_pet for update;
  update public.pet_listings set photo_path = p_path, updated_at = now() where pet_id = p_pet;
  return nullif(old_path, p_path);
end;
$$;

-- Same as 0017, counting the photos too.
create or replace function public.organization_storage_bytes(p_org uuid, p_except_name text default null)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(
    case when o.metadata ->> 'size' ~ '^[0-9]{1,18}$' then (o.metadata ->> 'size')::bigint else 0 end
  ), 0)::bigint
  from public.pets p
  join storage.objects o
    on o.bucket_id in ('documents', 'animal-photos')
   -- Prefix match on the canonical folder; see 0017.
   and o.name like p.id::text || '/%'
   and o.name is distinct from p_except_name
  where p.organization_id = p_org;
$$;

create or replace function public.enforce_organization_storage_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  org uuid;
  org_limit bigint;
  new_size bigint := case when new.metadata ->> 'size' ~ '^[0-9]{1,18}$' then (new.metadata ->> 'size')::bigint else 0 end;
begin
  if new.bucket_id not in ('documents', 'animal-photos') then
    return new;
  end if;
  select p.organization_id into org from public.pets p
  where p.id = public.try_uuid((storage.foldername(new.name))[1]);
  if org is null then
    return new;
  end if;
  -- The folder must be the pet id as written by the app (documents.storage_path requires it too);
  -- otherwise the prefix sum in organization_storage_bytes would not see the file.
  if (storage.foldername(new.name))[1] is distinct from public.try_uuid((storage.foldername(new.name))[1])::text then
    raise exception 'invalid_storage_path' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(org::text, 0));
  select o.storage_limit_bytes into org_limit from public.organizations o where o.id = org;
  if public.organization_storage_bytes(org, new.name) + new_size > org_limit then
    raise exception 'organization_storage_full' using errcode = '54000';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- What anyone can read
-- ---------------------------------------------------------------------------
-- Only these columns leave the database: no notes, microchip, dates or health history. The address of
-- a photo carries the animal's id, which opens nothing without being on its team. The last 200
-- animals added to the page, newest first.
create or replace function public.get_organization_animals(p_slug text)
returns table (
  name text,
  species text,
  breed text,
  sex text,
  age_months integer,
  weight_kg numeric,
  shelter_status text,
  description text,
  photo_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.name, p.species, p.breed, p.sex,
    case when p.birth_date <= current_date
      then (extract(year from age(current_date, p.birth_date)) * 12 + extract(month from age(current_date, p.birth_date)))::integer
    end,
    p.weight_kg, p.shelter_status, l.description, l.photo_path
  from public.organization_profiles page
  join public.organizations o on o.id = page.organization_id
  join public.pets p on p.organization_id = o.id
  join public.pet_listings l on l.pet_id = p.id
  where page.slug = p_slug and page.published and o.status = 'approved'
    and l.published_at is not null and p.shelter_status in ('available', 'foster')
  order by l.published_at desc, p.id
  limit 200;
$$;

revoke all on function public.delete_pet_listing(), public.require_organization_animal(uuid),
  public.set_pet_listing(uuid, text, boolean), public.can_upload_animal_photo(text),
  public.set_pet_photo(uuid, text), public.get_organization_animals(text)
  from public, anon, authenticated;
grant execute on function public.set_pet_listing(uuid, text, boolean), public.can_upload_animal_photo(text),
  public.set_pet_photo(uuid, text)
  to authenticated;
grant execute on function public.get_organization_animals(text) to anon, authenticated;
