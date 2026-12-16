-- Organization team (shelters and rescuers edition), on top of 0016_organizations.sql:
--   * invites with a role (admin, vet, volunteer): single use, revocable, valid for 7 days
--   * team management (change role, remove member, leave) with a last-admin guard, plus promotion
--     of the earliest member when the last admin's account is deleted
--   * one free donation link per organization (a URL or a bank alias; no records, no percentages)
--   * a storage limit per organization (default 1 GiB, set by platform admins), enforced on uploads
--     of organization animals' documents
-- Organization invites are separate from signup invites (0007/0008): they do not open
-- invite_only signups, so the invitee needs an account (or an open instance) first.
-- Error codes follow the pet functions: 42501 permission, 22023 invalid input, P0002 not found.

-- ---------------------------------------------------------------------------
-- Donation link and storage limit
-- ---------------------------------------------------------------------------
alter table public.organizations
  add column donation_link text
    check (donation_link is null or (length(donation_link) between 1 and 200 and donation_link = btrim(donation_link))),
  add column storage_limit_bytes bigint not null default 1073741824 check (storage_limit_bytes > 0);

-- ---------------------------------------------------------------------------
-- Invites
-- ---------------------------------------------------------------------------
create table public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- 64 hex characters from two random UUIDs, like pet_invites.
  token text not null unique
    default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  role text not null check (role in ('admin', 'vet', 'volunteer')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  check (expires_at > created_at),
  check (accepted_by is null or accepted_at is not null),
  check (revoked_at is null or accepted_at is null)
);
create index organization_invites_org_idx on public.organization_invites (organization_id, created_at desc);

-- Only admins read invites (a token grants a role). No write policies: writes go through the functions.
alter table public.organization_invites enable row level security;
revoke all on table public.organization_invites from anon, authenticated;
grant select on table public.organization_invites to authenticated;
create policy organization_invites_read on public.organization_invites
  for select to authenticated using (public.is_org_admin(organization_id));

-- Raises not_org_admin unless the caller is an admin of the organization (call require_mfa first).
-- Unknown organizations answer like foreign ones.
create or replace function public.require_org_admin(p_org uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_org_admin(p_org) then
    raise exception 'not_org_admin' using errcode = '42501';
  end if;
end;
$$;

-- Returns the token of a new invite with the given role. Admins only.
create or replace function public.create_organization_invite(p_org uuid, p_role text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_token text;
begin
  perform public.require_mfa();
  perform public.require_org_admin(p_org);
  if p_role is null or p_role not in ('admin', 'vet', 'volunteer') then
    raise exception 'invalid_organization_role' using errcode = '22023';
  end if;
  insert into public.organization_invites (organization_id, role, created_by)
  values (p_org, p_role, auth.uid())
  returning token into new_token;
  return new_token;
end;
$$;

-- Marks a pending invite as revoked (revoking twice is harmless). Errors: not_org_admin
-- (also for unknown invites), invite_used.
create or replace function public.revoke_organization_invite(p_invite uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite public.organization_invites%rowtype;
begin
  perform public.require_mfa();
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into invite from public.organization_invites i where i.id = p_invite for update;
  if not found or not public.is_org_admin(invite.organization_id) then
    raise exception 'not_org_admin' using errcode = '42501';
  end if;
  if invite.accepted_at is not null then
    raise exception 'invite_used' using errcode = '22023';
  end if;
  update public.organization_invites set revoked_at = coalesce(revoked_at, now()) where id = invite.id;
end;
$$;

-- Adds the caller to the organization with the invited role and returns its id. A caller who is
-- already a member gets the id back and keeps their role. Errors: invite_not_found, invite_used,
-- invite_revoked, invite_expired.
create or replace function public.accept_organization_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  invite public.organization_invites%rowtype;
  inserted integer;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into invite from public.organization_invites i where i.token = p_token for update;
  if not found then
    raise exception 'invite_not_found' using errcode = 'P0002';
  end if;
  if exists (
    select 1 from public.organization_members m
    where m.organization_id = invite.organization_id and m.user_id = caller
  ) then
    return invite.organization_id;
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

  insert into public.organization_members (organization_id, user_id, role)
  values (invite.organization_id, caller, invite.role)
  on conflict (organization_id, user_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then
    return invite.organization_id;
  end if;
  update public.organization_invites set accepted_by = caller, accepted_at = now() where id = invite.id;
  return invite.organization_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Team management with a last-admin guard
-- ---------------------------------------------------------------------------
-- Locks the organization's admin rows (so concurrent demotions and removals serialize) and
-- returns how many there are.
create or replace function public.lock_organization_admins(p_org uuid)
returns integer
language sql
volatile
security definer
set search_path = ''
as $$
  with locked as (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.role = 'admin'
    for update
  )
  select count(*)::integer from locked;
$$;

create or replace function public.set_organization_member_role(p_org uuid, p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_role_name text;
begin
  perform public.require_mfa();
  perform public.require_org_admin(p_org);
  if p_role is null or p_role not in ('admin', 'vet', 'volunteer') then
    raise exception 'invalid_organization_role' using errcode = '22023';
  end if;
  perform public.lock_organization_admins(p_org);
  select m.role into current_role_name from public.organization_members m
  where m.organization_id = p_org and m.user_id = p_user for update;
  if current_role_name is null then
    raise exception 'member_not_found' using errcode = 'P0002';
  end if;
  if current_role_name = 'admin' and p_role <> 'admin'
     and (select count(*) from public.organization_members m
          where m.organization_id = p_org and m.role = 'admin') = 1 then
    raise exception 'last_admin' using errcode = '22023';
  end if;
  update public.organization_members set role = p_role
  where organization_id = p_org and user_id = p_user;
end;
$$;

create or replace function public.remove_organization_member(p_org uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role text;
begin
  perform public.require_mfa();
  perform public.require_org_admin(p_org);
  if p_user = auth.uid() then
    raise exception 'cannot_remove_self' using errcode = '22023';
  end if;
  perform public.lock_organization_admins(p_org);
  select m.role into target_role from public.organization_members m
  where m.organization_id = p_org and m.user_id = p_user for update;
  if target_role is null then
    raise exception 'member_not_found' using errcode = 'P0002';
  end if;
  if target_role = 'admin'
     and (select count(*) from public.organization_members m
          where m.organization_id = p_org and m.role = 'admin') = 1 then
    raise exception 'last_admin' using errcode = '22023';
  end if;
  delete from public.organization_members where organization_id = p_org and user_id = p_user;
end;
$$;

create or replace function public.leave_organization(p_org uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_role text;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  perform public.lock_organization_admins(p_org);
  select m.role into caller_role from public.organization_members m
  where m.organization_id = p_org and m.user_id = caller for update;
  if caller_role is null then
    raise exception 'not_organization_member' using errcode = '42501';
  end if;
  if caller_role = 'admin'
     and (select count(*) from public.organization_members m
          where m.organization_id = p_org and m.role = 'admin') = 1 then
    raise exception 'last_admin' using errcode = '22023';
  end if;
  delete from public.organization_members where organization_id = p_org and user_id = caller;
end;
$$;

-- When the last admin's account is deleted (member rows cascade), the earliest remaining member
-- becomes admin, like pet_members_promote_owner for pets. Nothing happens when no member is left.
create or replace function public.organization_members_promote_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin'
     and not exists (
       select 1 from public.organization_members m where m.organization_id = old.organization_id and m.role = 'admin'
     ) then
    update public.organization_members m
    set role = 'admin'
    from (
      select organization_id, user_id from public.organization_members
      where organization_id = old.organization_id
      order by created_at, user_id
      limit 1
    ) next_admin
    where m.organization_id = next_admin.organization_id and m.user_id = next_admin.user_id;
  end if;
  return null;
end;
$$;
create trigger organization_members_promote_admin
  after delete on public.organization_members
  for each row execute function public.organization_members_promote_admin();

-- ---------------------------------------------------------------------------
-- Donation link
-- ---------------------------------------------------------------------------
-- One free field: a URL (a Mercado Pago link) or a bank alias. Blank or null clears it.
-- The app must render it as plain text unless it parses as an http(s) URL.
create or replace function public.set_organization_donation_link(p_org uuid, p_link text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cleaned text := nullif(btrim(p_link), '');
begin
  perform public.require_mfa();
  perform public.require_org_admin(p_org);
  if length(cleaned) > 200 then
    raise exception 'donation_link_too_long' using errcode = '22023';
  end if;
  update public.organizations set donation_link = cleaned where id = p_org;
end;
$$;

-- ---------------------------------------------------------------------------
-- Storage limit
-- ---------------------------------------------------------------------------
-- Platform admins only.
create or replace function public.set_organization_storage_limit(p_org uuid, p_bytes bigint)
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
  if p_bytes is null or p_bytes <= 0 then
    raise exception 'invalid_storage_limit' using errcode = '22023';
  end if;
  update public.organizations set storage_limit_bytes = p_bytes where id = p_org;
  if not found then
    raise exception 'organization_not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- Bytes stored in the 'documents' bucket under the organization's animals. The Storage API sets
-- metadata.size on the INSERT itself (verified against storage-api v1.106.5), so the sum is exact
-- for finished uploads. Internal: no client grant; members use organization_storage_used.
-- p_except_name leaves out one object (an upsert replaces it).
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
    on o.bucket_id = 'documents'
   -- Prefix match on the canonical folder. Uploads of organization animals must use it
   -- (enforce_organization_storage_limit), so 'ABC…' or '{abc…}' folders, which try_uuid would
   -- also resolve to the pet, never exist for them. The pattern is computed per pet, so this scans
   -- the bucket's objects on each organization upload: fine at shelter scale; if the bucket grows
   -- large, keep a per-organization usage counter instead.
   and o.name like p.id::text || '/%'
   and o.name is distinct from p_except_name
  where p.organization_id = p_org;
$$;

-- For the UI: members (and platform admins) read the bytes used.
create or replace function public.organization_storage_used(p_org uuid)
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_mfa();
  if not (public.is_org_member(p_org) or public.is_platform_admin()) then
    raise exception 'not_organization_member' using errcode = '42501';
  end if;
  return public.organization_storage_bytes(p_org);
end;
$$;

-- Rejects an upload that would take an organization over its limit: error 'organization_storage_full'
-- (sqlstate 54000, program_limit_exceeded). Personal animals, other buckets and folders that are
-- not an animal are never limited. The advisory lock serializes concurrent uploads of one
-- organization. Storage only INSERTs (metadata.size included); clients cannot UPDATE objects (0010).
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
  if new.bucket_id <> 'documents' then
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
create trigger enforce_organization_storage_limit
  before insert on storage.objects
  for each row execute function public.enforce_organization_storage_limit();

-- ---------------------------------------------------------------------------
-- Grants: everything is callable by signed-in users only; the helpers and trigger functions by nobody.
-- ---------------------------------------------------------------------------
revoke all on function public.require_org_admin(uuid), public.lock_organization_admins(uuid),
  public.organization_members_promote_admin(), public.organization_storage_bytes(uuid, text),
  public.enforce_organization_storage_limit(),
  public.create_organization_invite(uuid, text), public.revoke_organization_invite(uuid),
  public.accept_organization_invite(text), public.set_organization_member_role(uuid, uuid, text),
  public.remove_organization_member(uuid, uuid), public.leave_organization(uuid),
  public.set_organization_donation_link(uuid, text), public.set_organization_storage_limit(uuid, bigint),
  public.organization_storage_used(uuid)
  from public, anon, authenticated;
grant execute on function public.create_organization_invite(uuid, text), public.revoke_organization_invite(uuid),
  public.accept_organization_invite(text), public.set_organization_member_role(uuid, uuid, text),
  public.remove_organization_member(uuid, uuid), public.leave_organization(uuid),
  public.set_organization_donation_link(uuid, text), public.set_organization_storage_limit(uuid, bigint),
  public.organization_storage_used(uuid)
  to authenticated;
