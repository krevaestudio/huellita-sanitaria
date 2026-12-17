-- Three gaps in the adoption (0022): a link outlived its creator's admin role, a write of the team
-- that was under way when the animal was adopted still went through, and the organization's access
-- had nobody left to end it once the owner's account was deleted.

-- Same as 0022, and the creator must still be an admin of the animal's organization.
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
  if p_invite.revoked_at is not null or not exists (
    select 1
    from public.pets p
    join public.organization_members om on om.organization_id = p.organization_id
    where p.id = p_invite.pet_id and om.user_id = p_invite.created_by and om.role = 'admin'
  ) then
    raise exception 'invite_revoked' using errcode = '22023';
  end if;
  if p_invite.expires_at <= now() then
    raise exception 'invite_expired' using errcode = '22023';
  end if;
end;
$$;

-- Same as 0022, and the animal must have an owner, the only one who can end the access.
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
  ) and exists (
    select 1 from public.pet_members m where m.pet_id = target_pet and m.role = 'owner'
  );
$$;

-- Policies are checked when a write starts. One that waits for accept_adoption would be stored, with
-- its author's email in the activity log, on an animal that is no longer theirs. This trigger waits
-- for the adoption (it locks the pet) and checks again.
create or replace function public.require_current_pet_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec record;
  target uuid;
begin
  if auth.uid() is null then
    return null;
  end if;
  rec := case when tg_op = 'DELETE' then old else new end;
  if tg_table_name = 'medication_regimens' then
    select m.pet_id into target from public.medications m where m.id = rec.medication_id;
  else
    target := rec.pet_id;
  end if;
  perform 1 from public.pets p where p.id = target for key share;
  if found and not public.is_pet_member(target) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  return null;
end;
$$;
revoke all on function public.require_current_pet_member() from public, anon, authenticated;

-- Only direct writes: cascades (a deleted pet, document, medication or account) run inside a trigger.
do $$
declare
  t text;
begin
  foreach t in array array['documents', 'diagnoses', 'medications', 'medication_regimens', 'study_orders',
                           'lab_results', 'ai_analyses']
  loop
    execute format(
      'create trigger require_current_pet_member after insert or update or delete on public.%I
         for each row when (pg_trigger_depth() = 0) execute function public.require_current_pet_member()', t);
  end loop;
end $$;

-- The same for the animal itself. Before the write, because deleting it also deletes its members.
create or replace function public.require_current_pet_access()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null
     and not (case when tg_op = 'DELETE' then public.is_pet_owner(old.id) else public.is_pet_member(old.id) end) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function public.require_current_pet_access() from public, anon, authenticated;
create trigger require_current_pet_access before update or delete on public.pets
  for each row when (pg_trigger_depth() = 0) execute function public.require_current_pet_access();
