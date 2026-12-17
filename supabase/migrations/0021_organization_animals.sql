-- Shelter fields of organization animals: where each one stands, when it arrived, its microchip.
--
-- shelter_status  available, foster (in a foster home) or adopted. Always set for an
--                 organization's animal and never for a personal pet.
-- intake_date     the day the animal arrived; only for an organization's animal.
-- microchip       9 to 15 letters and digits without separators (ISO chips have 15 digits, older
--                 ones 9 or 10 characters). Any pet can have one: it stays with the animal.
--
-- Any member of the organization edits them, like the rest of the animal's record (0016).

alter table public.pets
  add column shelter_status text check (shelter_status in ('available', 'foster', 'adopted')),
  add column intake_date date,
  add column microchip text check (microchip ~ '^[0-9A-Z]{9,15}$');

-- Nobody edited these animals: keep the backfill out of their activity log (0011).
alter table public.pets disable trigger log_activity;
update public.pets set shelter_status = 'available' where organization_id is not null;
alter table public.pets enable trigger log_activity;

alter table public.pets add constraint pets_shelter_fields check (
  case when organization_id is null
    then shelter_status is null and intake_date is null
    else shelter_status is not null
  end
);

-- Same as 0016 with the three fields. Dropped first: new arguments would create a second function.
drop function public.create_org_pet(uuid, text, text, text, text, date, numeric, text);
create function public.create_org_pet(
  p_org uuid,
  p_name text,
  p_species text,
  p_breed text default null,
  p_sex text default null,
  p_birth_date date default null,
  p_weight_kg numeric default null,
  p_notes text default null,
  p_shelter_status text default 'available',
  p_intake_date date default null,
  p_microchip text default null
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

  insert into public.pets (name, species, breed, sex, birth_date, weight_kg, notes, organization_id,
                           shelter_status, intake_date, microchip)
  values (
    btrim(p_name),
    p_species,
    nullif(btrim(p_breed), ''),
    nullif(btrim(p_sex), ''),
    p_birth_date,
    p_weight_kg,
    nullif(btrim(p_notes), ''),
    p_org,
    p_shelter_status,
    p_intake_date,
    p_microchip
  )
  returning id into new_pet_id;
  return new_pet_id;
end;
$$;
revoke all on function public.create_org_pet(uuid, text, text, text, text, date, numeric, text, text, date, text)
  from public, anon;
grant execute on function public.create_org_pet(uuid, text, text, text, text, date, numeric, text, text, date, text)
  to authenticated;
