-- Organizations (shelters and rescuers edition). An animal belongs either to people (pet_members,
-- as before) or to an organization (pets.organization_id), whose members reach it the same way:
--   admin      everything a pet owner does (delete animals, read the change log, manage the team)
--   vet        sees and edits the health record of every animal; no deletes, no team management
--   volunteer  same as vet
-- Anyone signed in creates an organization; it starts pending and a platform admin (0014)
-- approves it before it can add animals. Membership works whatever the status.
--
-- Access still flows through is_pet_member / is_pet_owner, so every pet policy (tables and
-- Storage) covers organization animals without changes. Per-pet invites, member removal and
-- ownership transfer keep requiring a personal owner row (require_pet_owner), so they do not
-- apply to organization animals.

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80 and name = btrim(name)),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('admin', 'vet', 'volunteer')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members (user_id);

-- Null: a personal pet. An organization with animals cannot be deleted (they would lose every member).
alter table public.pets
  add column organization_id uuid references public.organizations (id) on delete restrict;
create index pets_organization_idx on public.pets (organization_id) where organization_id is not null;

-- Clients cannot move an animal into or out of an organization: a member could otherwise take an
-- animal out of its organization, or push a personal pet into someone else's. Only database
-- functions (security definer, such as the future adoption transfer) may change it.
-- Inserts need no guard: pets has no insert policy, so clients only create animals through
-- create_pet and create_org_pet (pinned in 16_organizations.test.sql).
create or replace function public.pets_organization_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.organization_id is distinct from old.organization_id
     and current_user in ('anon', 'authenticated') then
    raise exception 'pet_organization_immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger pets_organization_immutable
  before update of organization_id on public.pets
  for each row execute function public.pets_organization_immutable();

-- Membership helpers. security definer: they read tables the caller may not see.
create or replace function public.is_org_member(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_satisfied() and exists (
    select 1 from public.organization_members m
    where m.organization_id = target_org and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_org_admin(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_satisfied() and exists (
    select 1 from public.organization_members m
    where m.organization_id = target_org and m.user_id = auth.uid() and m.role = 'admin'
  );
$$;

-- Pet access: personal member, or member of the animal's organization.
create or replace function public.is_pet_member(target_pet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_satisfied() and (
    exists (
      select 1 from public.pet_members m
      where m.pet_id = target_pet and m.user_id = auth.uid()
    )
    or exists (
      select 1
      from public.pets p
      join public.organization_members om on om.organization_id = p.organization_id
      where p.id = target_pet and om.user_id = auth.uid()
    )
  );
$$;

-- Owner powers: personal owner, or admin of the animal's organization.
create or replace function public.is_pet_owner(target_pet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_satisfied() and (
    exists (
      select 1 from public.pet_members m
      where m.pet_id = target_pet and m.user_id = auth.uid() and m.role = 'owner'
    )
    or exists (
      select 1
      from public.pets p
      join public.organization_members om on om.organization_id = p.organization_id
      where p.id = target_pet and om.user_id = auth.uid() and om.role = 'admin'
    )
  );
$$;

-- RLS: members (and platform admins, who approve) read organizations; members read their team.
-- No client writes: everything goes through the functions below.
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
revoke all on table public.organizations, public.organization_members from anon, authenticated;
grant select on table public.organizations, public.organization_members to authenticated;

create policy organizations_read on public.organizations
  for select to authenticated using (public.is_org_member(id) or public.is_platform_admin());
create policy organization_members_read on public.organization_members
  for select to authenticated using (public.is_org_member(organization_id));

-- Creates a pending organization with the caller as its admin.
create or replace function public.create_organization(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  new_org_id uuid;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_name is null or btrim(p_name) = '' then
    raise exception 'organization_name_required' using errcode = '22023';
  end if;
  if length(btrim(p_name)) > 80 then
    raise exception 'organization_name_too_long' using errcode = '22023';
  end if;

  insert into public.organizations (name, created_by) values (btrim(p_name), caller)
  returning id into new_org_id;
  insert into public.organization_members (organization_id, user_id, role)
  values (new_org_id, caller, 'admin');
  return new_org_id;
end;
$$;

-- Platform admins approve or reject an organization (or set it back to pending).
create or replace function public.set_organization_status(p_org uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_mfa();
  if not public.is_platform_admin() then
    raise exception 'not_platform_admin' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('pending', 'approved', 'rejected') then
    raise exception 'invalid_organization_status' using errcode = '22023';
  end if;
  update public.organizations set status = p_status where id = p_org;
  if not found then
    raise exception 'organization_not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- Adds an animal to an approved organization; any member may (intake is everyday work).
-- Same checks as create_pet (0012), but no personal owner row: the organization owns it.
create or replace function public.create_org_pet(
  p_org uuid,
  p_name text,
  p_species text,
  p_breed text default null,
  p_sex text default null,
  p_birth_date date default null,
  p_weight_kg numeric default null,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  org_status text;
  new_pet_id uuid;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_org_member(p_org) then
    raise exception 'not_organization_member' using errcode = '42501';
  end if;
  select status into org_status from public.organizations where id = p_org;
  if org_status is distinct from 'approved' then
    raise exception 'organization_not_approved' using errcode = '42501';
  end if;
  if p_name is null or btrim(p_name) = '' then
    raise exception 'pet_name_required' using errcode = '22023';
  end if;
  if p_species is null
     or p_species not in ('dog', 'cat', 'bird', 'rabbit', 'rodent', 'ferret', 'reptile', 'other') then
    raise exception 'invalid_species' using errcode = '22023';
  end if;

  insert into public.pets (name, species, breed, sex, birth_date, weight_kg, notes, organization_id)
  values (
    btrim(p_name),
    p_species,
    nullif(btrim(p_breed), ''),
    nullif(btrim(p_sex), ''),
    p_birth_date,
    p_weight_kg,
    nullif(btrim(p_notes), ''),
    p_org
  )
  returning id into new_pet_id;
  return new_pet_id;
end;
$$;

revoke all on function public.is_org_member(uuid), public.is_org_admin(uuid),
  public.create_organization(text), public.set_organization_status(uuid, text),
  public.create_org_pet(uuid, text, text, text, text, date, numeric, text)
  from public, anon;
grant execute on function public.is_org_member(uuid), public.is_org_admin(uuid),
  public.create_organization(text), public.set_organization_status(uuid, text),
  public.create_org_pet(uuid, text, text, text, text, date, numeric, text)
  to authenticated;
