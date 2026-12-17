-- Adoption: an organization's animal moves to the adopter's account with its whole history.
--
-- An organization admin creates a single-use link (7 days, revocable). Whoever accepts it becomes
-- the owner: the animal leaves the organization and every record and file stays with it. The
-- organization's team keeps reading the animal and its history, later records included, but cannot
-- change anything. It is not told who adopted: later records carry only the account's internal id
-- (uploaded_by, created_by, a file's owner). The owner ends that access at any time by deleting the
-- row in adoptions (the accept page and the pet's edit page say so).

-- ---------------------------------------------------------------------------
-- Links: pet_invites rows, so the signup hook (0019) also lets an adopter create an account
-- ---------------------------------------------------------------------------
alter table public.pet_invites add column adoption boolean not null default false;

create table public.adoptions (
  pet_id uuid primary key references public.pets (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- As it was at the adoption: the owner cannot read the organization.
  organization_name text not null,
  intake_date date,
  adopted_at timestamptz not null default now()
);
create index adoptions_organization_idx on public.adoptions (organization_id);

-- A member of the organization the animal was adopted from, while the owner allows it. Read only:
-- it appears in select policies alone, never in is_pet_member or is_pet_owner.
create or replace function public.is_adoption_follower(target_pet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_satisfied() and exists (
    select 1
    from public.adoptions a
    join public.organization_members om on om.organization_id = a.organization_id
    where a.pet_id = target_pet and om.user_id = auth.uid()
  );
$$;

alter table public.adoptions enable row level security;
revoke all on table public.adoptions from anon, authenticated;
grant select, delete on table public.adoptions to authenticated;
create policy adoptions_read on public.adoptions
  for select to authenticated using (public.is_pet_member(pet_id) or public.is_org_member(organization_id));
create policy "owner ends the organization's access" on public.adoptions
  for delete to authenticated using (public.is_pet_owner(pet_id));

-- Read access for followers. The activity log, members and invites stay with the owner.
create policy "adoption followers read pet" on public.pets
  for select to authenticated using (public.is_adoption_follower(id));
do $$
declare
  t text;
begin
  foreach t in array array['documents', 'diagnoses', 'medications', 'study_orders', 'lab_results', 'ai_analyses']
  loop
    execute format(
      'create policy "adoption followers read %1$s" on public.%1$I for select to authenticated
         using (public.is_adoption_follower(pet_id))', t);
  end loop;
end $$;
create policy "adoption followers read regimens" on public.medication_regimens
  for select to authenticated using (
    exists (select 1 from public.medications m where m.id = medication_id and public.is_adoption_follower(m.pet_id)));
create policy "adoption followers read documents" on storage.objects
  for select to authenticated using (
    bucket_id = 'documents' and public.is_adoption_follower(public.try_uuid((storage.foldername(name))[1])));

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------
-- Returns the token of a new adoption link. Admins of the animal's organization only; personal
-- and unknown animals answer like foreign ones. Revoked with revoke_pet_invite (0012).
create or replace function public.create_adoption_invite(p_pet uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  org uuid;
  new_token text;
begin
  perform public.require_mfa();
  -- Shared lock: a link is not created while the animal is being adopted.
  select p.organization_id into org from public.pets p where p.id = p_pet for share;
  perform public.require_org_admin(org);
  insert into public.pet_invites (pet_id, created_by, adoption)
  values (p_pet, auth.uid(), true)
  returning token into new_token;
  return new_token;
end;
$$;

-- Raises invite_not_found, invite_used, invite_revoked or invite_expired unless the link can be used.
create or replace function public.check_adoption_invite(p_invite public.pet_invites)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_invite.id is null or not p_invite.adoption then
    raise exception 'invite_not_found' using errcode = 'P0002';
  end if;
  if p_invite.accepted_at is not null then
    raise exception 'invite_used' using errcode = '22023';
  end if;
  if p_invite.revoked_at is not null then
    raise exception 'invite_revoked' using errcode = '22023';
  end if;
  if p_invite.expires_at <= now() then
    raise exception 'invite_expired' using errcode = '22023';
  end if;
end;
$$;

-- What the adopter is told before accepting: the animal and the shelter, nothing else.
create or replace function public.get_adoption_invite(p_token text)
returns table (pet_name text, species text, organization_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  invite public.pet_invites%rowtype;
begin
  perform public.require_mfa();
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into invite from public.pet_invites i where i.token = p_token;
  perform public.check_adoption_invite(invite);
  return query
    select p.name, p.species, o.name
    from public.pets p
    join public.organizations o on o.id = p.organization_id
    where p.id = invite.pet_id;
end;
$$;

-- Moves the animal to the caller, who becomes its owner, and returns its id. The adopter can
-- repeat the call and gets the id back. Same errors as check_adoption_invite.
create or replace function public.accept_adoption(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  animal public.pets%rowtype;
  invite public.pet_invites%rowtype;
  org_name text;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- The animal is locked before its links: two of its links accepted at once run one after the other.
  select p.* into animal from public.pets p
  where p.id = (select i.pet_id from public.pet_invites i where i.token = p_token and i.adoption)
  for update;
  select * into invite from public.pet_invites i where i.token = p_token for update;
  if invite.adoption and invite.accepted_by = caller and exists (
    select 1 from public.pet_members m where m.pet_id = invite.pet_id and m.user_id = caller
  ) then
    return invite.pet_id;
  end if;
  perform public.check_adoption_invite(invite);
  select o.name into org_name from public.organizations o where o.id = animal.organization_id;
  if org_name is null then
    raise exception 'invite_used' using errcode = '22023';
  end if;

  -- The team's emails must not reach the adopter, who now reads the activity log.
  update public.activity_log set actor_name = org_name where pet_id = animal.id and actor_name is not null;

  insert into public.adoptions (pet_id, organization_id, organization_name, intake_date)
  values (animal.id, animal.organization_id, org_name, animal.intake_date);
  insert into public.pet_members (pet_id, user_id, role) values (animal.id, caller, 'owner');
  update public.pets
  set organization_id = null, shelter_status = null, intake_date = null
  where id = animal.id;

  update public.pet_invites set accepted_by = caller, accepted_at = now() where id = invite.id;
  update public.pet_invites set revoked_at = now()
  where pet_id = animal.id and adoption and accepted_at is null and revoked_at is null;
  return animal.id;
end;
$$;

-- Same as 0012, except that an adoption link is not a caregiver invite.
create or replace function public.accept_pet_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  invite public.pet_invites%rowtype;
  inserted integer;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into invite from public.pet_invites i where i.token = p_token and not i.adoption for update;
  if not found then
    raise exception 'invite_not_found' using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.pet_members m where m.pet_id = invite.pet_id and m.user_id = caller
  ) then
    return invite.pet_id;
  end if;

  if invite.accepted_at is not null then
    raise exception 'invite_used' using errcode = '22023';
  end if;
  if invite.revoked_at is not null then
    raise exception 'invite_revoked' using errcode = '22023';
  end if;
  if invite.expires_at <= now() then
    raise exception 'invite_expired' using errcode = '22023';
  end if;

  insert into public.pet_members (pet_id, user_id)
  values (invite.pet_id, caller)
  on conflict (pet_id, user_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then
    return invite.pet_id;
  end if;

  update public.pet_invites
  set accepted_by = caller, accepted_at = now()
  where id = invite.id;

  return invite.pet_id;
end;
$$;

revoke all on function public.is_adoption_follower(uuid), public.create_adoption_invite(uuid),
  public.get_adoption_invite(text), public.accept_adoption(text) from public, anon;
grant execute on function public.is_adoption_follower(uuid), public.create_adoption_invite(uuid),
  public.get_adoption_invite(text), public.accept_adoption(text) to authenticated;
-- Internal: only the functions above call it.
revoke all on function public.check_adoption_invite(public.pet_invites) from public, anon, authenticated;
