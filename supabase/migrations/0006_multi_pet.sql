-- Multiple pets and caregivers: self-service pet creation and shareable invite links.
-- Pets and memberships still have no direct insert policies: every write goes through the
-- security definer functions below, which check auth.uid() themselves. Run once.

-- ---------------------------------------------------------------------------
-- create_pet: insert a pet and the caller's membership atomically
-- ---------------------------------------------------------------------------
create or replace function public.create_pet(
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
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  new_pet_id uuid;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_name is null or btrim(p_name) = '' then
    raise exception 'pet_name_required' using errcode = '22023';
  end if;

  -- pets_species_check (0005_species.sql) rejects unsupported species.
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

  insert into public.pet_members (pet_id, user_id)
  values (new_pet_id, caller);

  return new_pet_id;
end;
$$;
revoke all on function public.create_pet(text, text, text, text, date, numeric, text) from public, anon;
grant execute on function public.create_pet(text, text, text, text, date, numeric, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Invites: shareable single-use links, valid for 7 days
-- ---------------------------------------------------------------------------
create table public.pet_invites (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  -- 64 hex characters from two random UUIDs (~244 random bits); no pgcrypto dependency.
  token text not null unique
    default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  check (expires_at > created_at),
  -- accepted_by may be nulled later (user deleted); accepted_at stays as the record.
  check (accepted_by is null or accepted_at is not null)
);
create index pet_invites_pet_idx on public.pet_invites (pet_id, created_at desc);

alter table public.pet_invites enable row level security;

-- Members can list their pets' invites. No insert/update/delete policies: writes go
-- through create_pet_invite / accept_pet_invite.
create policy "members read invites" on public.pet_invites
  for select to authenticated using (public.is_pet_member(pet_id));

-- Returns the token of a new invite for a pet the caller belongs to.
create or replace function public.create_pet_invite(p_pet_id uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  new_token text;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.pet_members m where m.pet_id = p_pet_id and m.user_id = caller
  ) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;

  insert into public.pet_invites (pet_id, created_by)
  values (p_pet_id, caller)
  returning token into new_token;

  return new_token;
end;
$$;
revoke all on function public.create_pet_invite(uuid) from public, anon;
grant execute on function public.create_pet_invite(uuid) to authenticated;

-- Adds the caller to the invite's pet and returns the pet id.
-- Errors (message is a stable code the app maps to copy): not_authenticated,
-- invite_not_found, invite_used, invite_expired.
-- A caller who is already a member gets the pet id back without consuming the invite,
-- so the link stays usable by the person it was meant for.
create or replace function public.accept_pet_invite(p_token text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  invite public.pet_invites%rowtype;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- Row lock: two concurrent accepts of the same token cannot both succeed.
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
  if invite.expires_at <= now() then
    raise exception 'invite_expired' using errcode = '22023';
  end if;

  insert into public.pet_members (pet_id, user_id)
  values (invite.pet_id, caller);

  update public.pet_invites
  set accepted_by = caller, accepted_at = now()
  where id = invite.id;

  return invite.pet_id;
end;
$$;
revoke all on function public.accept_pet_invite(text) from public, anon;
grant execute on function public.accept_pet_invite(text) to authenticated;
