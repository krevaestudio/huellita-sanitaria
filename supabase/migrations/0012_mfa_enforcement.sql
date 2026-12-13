-- Second factor enforcement. Users who turned on TOTP must reach pet data from an aal2 session
-- (password and code); otherwise a stolen password alone would work through direct API calls,
-- since the app's sign-in screen is only a convenience. Users without a verified factor are not
-- affected.
--
-- Every pet policy (tables and Storage) and the owner checks go through is_pet_member and
-- is_pet_owner, so adding the check there covers them. The RPCs also call require_mfa first,
-- because some of them only check auth.uid() (create_pet, accept_pet_invite, leave_pet).

-- True when the session needs no second factor: aal2, or no verified factor for the caller.
-- security definer: auth.mfa_factors is not readable by clients.
create or replace function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = auth.uid() and f.status = 'verified'
    );
$$;

-- Raises mfa_required unless mfa_satisfied().
create or replace function public.require_mfa()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.mfa_satisfied() from public, anon;
revoke all on function public.require_mfa() from public, anon;
grant execute on function public.mfa_satisfied() to authenticated;
grant execute on function public.require_mfa() to authenticated;

create or replace function public.is_pet_member(target_pet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_satisfied() and exists (
    select 1 from public.pet_members m
    where m.pet_id = target_pet and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_pet_owner(target_pet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_satisfied() and exists (
    select 1 from public.pet_members m
    where m.pet_id = target_pet and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

-- RPCs: unchanged bodies (as of 0011) with require_mfa() as the first statement.

CREATE OR REPLACE FUNCTION public.create_pet(p_name text, p_species text, p_breed text DEFAULT NULL::text, p_sex text DEFAULT NULL::text, p_birth_date date DEFAULT NULL::date, p_weight_kg numeric DEFAULT NULL::numeric, p_notes text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  caller uuid := auth.uid();
  new_pet_id uuid;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_name is null or btrim(p_name) = '' then
    raise exception 'pet_name_required' using errcode = '22023';
  end if;
  if p_species is null
     or p_species not in ('dog', 'cat', 'bird', 'rabbit', 'rodent', 'ferret', 'reptile', 'other') then
    raise exception 'invalid_species' using errcode = '22023';
  end if;

  insert into public.pets (name, species, breed, sex, birth_date, weight_kg, notes)
  values (
    btrim(p_name),
    p_species,
    nullif(btrim(p_breed), ''),
    nullif(btrim(p_sex), ''),
    p_birth_date,
    p_weight_kg,
    nullif(btrim(p_notes), '')
  )
  returning id into new_pet_id;

  insert into public.pet_members (pet_id, user_id, role)
  values (new_pet_id, caller, 'owner');

  return new_pet_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.accept_pet_invite(p_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  caller uuid := auth.uid();
  invite public.pet_invites%rowtype;
  inserted integer;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into invite from public.pet_invites i where i.token = p_token for update;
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
$function$;

CREATE OR REPLACE FUNCTION public.create_pet_invite(p_pet_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  caller uuid := auth.uid();
  new_token text;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.pet_members m where m.pet_id = p_pet_id and m.user_id = caller
  ) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  perform public.require_pet_owner(p_pet_id);

  insert into public.pet_invites (pet_id, created_by)
  values (p_pet_id, caller)
  returning token into new_token;

  return new_token;
end;
$function$;

CREATE OR REPLACE FUNCTION public.leave_pet(p_pet_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  caller uuid := auth.uid();
  caller_role text;
begin
  perform public.require_mfa();
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select m.role into caller_role from public.pet_members m
  where m.pet_id = p_pet_id and m.user_id = caller
  for update;
  if caller_role is null then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  if caller_role = 'owner' then
    raise exception 'owner_must_transfer' using errcode = '22023';
  end if;
  delete from public.pet_members m where m.pet_id = p_pet_id and m.user_id = caller;
end;
$function$;

CREATE OR REPLACE FUNCTION public.remove_pet_member(p_pet_id uuid, p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  caller uuid;
begin
  perform public.require_mfa();
  caller := public.require_pet_owner(p_pet_id);
  if p_user_id = caller then
    raise exception 'cannot_remove_self' using errcode = '22023';
  end if;
  delete from public.pet_members m where m.pet_id = p_pet_id and m.user_id = p_user_id;
  if not found then
    raise exception 'member_not_found' using errcode = 'P0002';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.revoke_pet_invite(p_invite_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  invite public.pet_invites%rowtype;
begin
  perform public.require_mfa();
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into invite from public.pet_invites i where i.id = p_invite_id for update;
  -- Unknown ids answer like foreign ones: callers learn nothing about other pets' invites.
  if not found or not public.is_pet_owner(invite.pet_id) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if invite.accepted_at is not null then
    raise exception 'invite_used' using errcode = '22023';
  end if;
  update public.pet_invites set revoked_at = coalesce(revoked_at, now()) where id = invite.id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.transfer_pet_ownership(p_pet_id uuid, p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  caller uuid;
begin
  perform public.require_mfa();
  caller := public.require_pet_owner(p_pet_id);
  if p_user_id = caller then
    raise exception 'already_owner' using errcode = '22023';
  end if;
  -- Lock both rows so a concurrent removal or transfer cannot interleave.
  perform 1 from public.pet_members m
  where m.pet_id = p_pet_id and m.user_id in (caller, p_user_id)
  for update;
  if not exists (select 1 from public.pet_members m where m.pet_id = p_pet_id and m.user_id = p_user_id) then
    raise exception 'member_not_found' using errcode = 'P0002';
  end if;
  -- Demote first: the partial unique index allows a single owner at any moment.
  update public.pet_members set role = 'caregiver' where pet_id = p_pet_id and user_id = caller;
  update public.pet_members set role = 'owner' where pet_id = p_pet_id and user_id = p_user_id;
end;
$function$;
