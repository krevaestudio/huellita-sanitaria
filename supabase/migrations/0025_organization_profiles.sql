-- Public page of an approved organization (/refugios/<slug>): banner, description, WhatsApp,
-- Instagram, address and the donation link of 0017. Its admins write it and decide when it is public.
--   * organization_profiles  one row per organization, read by its team
--   * get_organization_profile  what anyone can read, and only while published and approved
--   * bucket organization-banners  public images, uploaded by admins
-- Error codes follow the organization functions: 42501 permission, 22023 invalid input.

create table public.organization_profiles (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  -- Address of the page. Also a valid subdomain label, in case pages move to one.
  slug text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 40),
  description text check (length(description) between 1 and 600 and description = btrim(description)),
  -- As typed, with the country code; the app builds the link from its digits.
  whatsapp text check (
    whatsapp ~ '^\+[0-9][0-9 ()-]{6,28}$' and length(regexp_replace(whatsapp, '[^0-9]', '', 'g')) between 8 and 15
  ),
  -- The user name, without @ or address.
  instagram text check (instagram ~ '^[a-z0-9._]{1,30}$'),
  address text check (length(address) between 1 and 200 and address = btrim(address)),
  -- Object in the organization-banners bucket. Null: the app shows its default banner.
  banner_path text,
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  check (slug is not null or not published)
);

-- The team (and platform admins) read it; every write goes through the functions below.
alter table public.organization_profiles enable row level security;
revoke all on table public.organization_profiles from anon, authenticated;
grant select on table public.organization_profiles to authenticated;
create policy organization_profiles_read on public.organization_profiles
  for select to authenticated using (public.is_org_member(organization_id) or public.is_platform_admin());

-- Raises unless the caller is an admin of an approved organization. A pending one cannot take an
-- address or publish anything.
create or replace function public.require_approved_org_admin(p_org uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_mfa();
  perform public.require_org_admin(p_org);
  if not exists (select 1 from public.organizations o where o.id = p_org and o.status = 'approved') then
    raise exception 'organization_not_approved' using errcode = '42501';
  end if;
end;
$$;

-- Saves the address and the contact data (blank clears a value, except the address, which is
-- required). Errors: invalid_slug, slug_taken, description_too_long, invalid_whatsapp,
-- invalid_instagram, address_too_long.
create or replace function public.set_organization_profile(
  p_org uuid,
  p_slug text,
  p_description text,
  p_whatsapp text,
  p_instagram text,
  p_address text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_slug text := lower(btrim(p_slug));
  new_description text := nullif(btrim(p_description), '');
  new_whatsapp text := nullif(btrim(p_whatsapp), '');
  new_instagram text := nullif(lower(btrim(p_instagram)), '');
  new_address text := nullif(btrim(p_address), '');
begin
  perform public.require_approved_org_admin(p_org);
  if new_slug is null or new_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(new_slug) not between 3 and 40 then
    raise exception 'invalid_slug' using errcode = '22023';
  end if;
  -- Names that would pass for the platform itself.
  if new_slug in ('www', 'api', 'app', 'admin', 'administracion', 'mail', 'correo', 'soporte', 'ayuda',
                  'donar', 'donaciones', 'huellita', 'huellita-sanitaria', 'huellitasanitaria', 'refugios') then
    raise exception 'slug_taken' using errcode = '22023';
  end if;
  if length(new_description) > 600 then
    raise exception 'description_too_long' using errcode = '22023';
  end if;
  if new_whatsapp !~ '^\+[0-9][0-9 ()-]{6,28}$'
     or length(regexp_replace(new_whatsapp, '[^0-9]', '', 'g')) not between 8 and 15 then
    raise exception 'invalid_whatsapp' using errcode = '22023';
  end if;
  if new_instagram !~ '^[a-z0-9._]{1,30}$' then
    raise exception 'invalid_instagram' using errcode = '22023';
  end if;
  if length(new_address) > 200 then
    raise exception 'address_too_long' using errcode = '22023';
  end if;

  insert into public.organization_profiles (organization_id, slug, description, whatsapp, instagram, address)
  values (p_org, new_slug, new_description, new_whatsapp, new_instagram, new_address)
  on conflict (organization_id) do update
  set slug = excluded.slug, description = excluded.description, whatsapp = excluded.whatsapp,
      instagram = excluded.instagram, address = excluded.address, updated_at = now();
exception
  -- The only unique value besides the organization itself, which the upsert handles.
  when unique_violation then
    raise exception 'slug_taken' using errcode = '22023';
end;
$$;

-- Turns the page on or off. Error: slug_required.
create or replace function public.set_organization_profile_published(p_org uuid, p_published boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_published then
    perform public.require_approved_org_admin(p_org);
  else
    -- Taking the page down never depends on the approval.
    perform public.require_mfa();
    perform public.require_org_admin(p_org);
  end if;
  update public.organization_profiles set published = coalesce(p_published, false), updated_at = now()
  where organization_id = p_org and (slug is not null or not coalesce(p_published, false));
  if not found and p_published then
    raise exception 'slug_required' using errcode = '22023';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Banner
-- ---------------------------------------------------------------------------
-- Public bucket: the page has no session. Names are random, and only images are accepted.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('organization-banners', 'organization-banners', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- '<organization id>/<random uuid>.<image extension>', for an admin of that approved organization,
-- with up to 5 files: banners do not count for the organization's storage limit.
create or replace function public.can_upload_organization_banner(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp)$'
    and public.is_org_admin(public.try_uuid(split_part(p_name, '/', 1)))
    and exists (
      select 1 from public.organizations o
      where o.id = public.try_uuid(split_part(p_name, '/', 1)) and o.status = 'approved'
    )
    and (
      select count(*) from storage.objects f
      where f.bucket_id = 'organization-banners' and f.name like split_part(p_name, '/', 1) || '/%'
    ) < 5;
$$;

create policy "org admins upload banners" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'organization-banners' and public.can_upload_organization_banner(name));
-- Storage needs to read an object to delete it. Visitors use the public address, without a policy.
create policy "org admins read banners" on storage.objects
  for select to authenticated
  using (bucket_id = 'organization-banners' and public.is_org_admin(public.try_uuid((storage.foldername(name))[1])));
create policy "org admins delete banners" on storage.objects
  for delete to authenticated
  using (bucket_id = 'organization-banners' and public.is_org_admin(public.try_uuid((storage.foldername(name))[1])));

-- Uses an uploaded file as the banner (null: back to the default one) and returns the path of the
-- one it replaces, for the app to delete. Error: banner_not_found.
create or replace function public.set_organization_banner(p_org uuid, p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_path text;
begin
  perform public.require_approved_org_admin(p_org);
  if p_path is not null and (split_part(p_path, '/', 1) <> p_org::text or not exists (
    select 1 from storage.objects f where f.bucket_id = 'organization-banners' and f.name = p_path
  )) then
    raise exception 'banner_not_found' using errcode = '22023';
  end if;
  insert into public.organization_profiles (organization_id) values (p_org) on conflict (organization_id) do nothing;
  select banner_path into old_path from public.organization_profiles where organization_id = p_org for update;
  update public.organization_profiles set banner_path = p_path, updated_at = now() where organization_id = p_org;
  return nullif(old_path, p_path);
end;
$$;

-- ---------------------------------------------------------------------------
-- What anyone can read
-- ---------------------------------------------------------------------------
-- Only these columns leave the database, and only for a published page of an approved organization.
create or replace function public.get_organization_profile(p_slug text)
returns table (
  name text,
  description text,
  whatsapp text,
  instagram text,
  address text,
  donation_link text,
  banner_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select o.name, p.description, p.whatsapp, p.instagram, p.address, o.donation_link, p.banner_path
  from public.organization_profiles p
  join public.organizations o on o.id = p.organization_id
  where p.slug = p_slug and p.published and o.status = 'approved';
$$;

revoke all on function public.require_approved_org_admin(uuid),
  public.set_organization_profile(uuid, text, text, text, text, text),
  public.set_organization_profile_published(uuid, boolean), public.can_upload_organization_banner(text),
  public.set_organization_banner(uuid, text), public.get_organization_profile(text)
  from public, anon, authenticated;
grant execute on function public.set_organization_profile(uuid, text, text, text, text, text),
  public.set_organization_profile_published(uuid, boolean), public.can_upload_organization_banner(text),
  public.set_organization_banner(uuid, text)
  to authenticated;
grant execute on function public.get_organization_profile(text) to anon, authenticated;
