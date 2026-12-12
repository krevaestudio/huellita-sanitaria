-- Access model and data integrity hardening. Run once.
--
-- 1. Owner + caregivers: every pet has exactly one owner (its creator; for existing pets the
--    earliest member). Only the owner creates, reads and revokes invites, removes caregivers,
--    transfers ownership and deletes the pet. Caregivers create and edit records and can leave.
-- 2. Same-pet references: foreign key checks bypass RLS, so a user who belongs to two pets could
--    link one pet's records to the other pet's documents. Composite foreign keys (and a trigger
--    for regimens, which have no pet_id) tie every document reference to the record's own pet.
--    Document paths, pets and types are fixed after insert and must match the storage layout.
-- 3. Signup: the before_user_created hook records each invite token it accepts, so one token
--    signs up one account even if the account later edits its metadata; revoked invites are
--    rejected; new installs default to invite_only, with a bootstrap for the very first account.

-- ===========================================================================
-- 1. Owner role
-- ===========================================================================
alter table public.pet_members
  add column role text not null default 'caregiver'
    constraint pet_members_role_check check (role in ('owner', 'caregiver'));

-- Existing pets: the earliest member (ties broken by user id) becomes the owner.
update public.pet_members m
set role = 'owner'
from (
  select distinct on (pet_id) pet_id, user_id
  from public.pet_members
  order by pet_id, created_at, user_id
) first_member
where m.pet_id = first_member.pet_id and m.user_id = first_member.user_id;

-- At most one owner per pet; the functions below keep it at exactly one while members remain.
create unique index pet_members_one_owner_idx on public.pet_members (pet_id) where role = 'owner';

-- security definer avoids recursive RLS evaluation on pet_members (like is_pet_member).
create or replace function public.is_pet_owner(target_pet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pet_members m
    where m.pet_id = target_pet and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;
revoke all on function public.is_pet_owner(uuid) from public, anon;
grant execute on function public.is_pet_owner(uuid) to authenticated;

-- When an owner's account is deleted (auth.users cascade), the earliest remaining member takes
-- over, so a pet with members never ends up without an owner.
create or replace function public.pet_members_promote_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'owner'
     and not exists (select 1 from public.pet_members m where m.pet_id = old.pet_id and m.role = 'owner') then
    update public.pet_members m
    set role = 'owner'
    from (
      select pet_id, user_id from public.pet_members
      where pet_id = old.pet_id
      order by created_at, user_id
      limit 1
    ) next_owner
    where m.pet_id = next_owner.pet_id and m.user_id = next_owner.user_id;
  end if;
  return null;
end;
$$;
revoke all on function public.pet_members_promote_owner() from public, anon, authenticated;

create trigger pet_members_promote_owner
  after delete on public.pet_members
  for each row execute function public.pet_members_promote_owner();

-- Only the owner deletes a pet (cascades to its records, memberships and invites). Updates stay
-- open to every member ("members update pet" in 0001_init.sql).
create policy "owner deletes pet" on public.pets
  for delete to authenticated using (public.is_pet_owner(id));

-- create_pet: same as 0006_multi_pet.sql, but the creator becomes the owner.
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
$$;
revoke all on function public.create_pet(text, text, text, text, date, numeric, text) from public, anon;
grant execute on function public.create_pet(text, text, text, text, date, numeric, text) to authenticated;

-- Raises not_authenticated / not_a_member / not_owner unless the caller owns the pet.
create or replace function public.require_pet_owner(p_pet_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_role text;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select m.role into caller_role from public.pet_members m where m.pet_id = p_pet_id and m.user_id = caller;
  if caller_role is distinct from 'owner' then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  return caller;
end;
$$;
revoke all on function public.require_pet_owner(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Invites: owner only, revocable
-- ---------------------------------------------------------------------------
alter table public.pet_invites
  add column revoked_at timestamptz,
  add constraint pet_invites_not_accepted_and_revoked check (revoked_at is null or accepted_at is null);

-- Pending invite tokens are credentials: only the owner can read them.
drop policy "members read invites" on public.pet_invites;
create policy "owner reads invites" on public.pet_invites
  for select to authenticated using (public.is_pet_owner(pet_id));

-- Same as 0006_multi_pet.sql, restricted to the owner. Non-members keep the not_a_member code.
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
  perform public.require_pet_owner(p_pet_id);

  insert into public.pet_invites (pet_id, created_by)
  values (p_pet_id, caller)
  returning token into new_token;

  return new_token;
end;
$$;
revoke all on function public.create_pet_invite(uuid) from public, anon;
grant execute on function public.create_pet_invite(uuid) to authenticated;

-- Marks a pending invite as revoked. Errors: not_owner, invite_not_found, invite_used.
create or replace function public.revoke_pet_invite(p_invite_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  invite public.pet_invites%rowtype;
begin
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
$$;
revoke all on function public.revoke_pet_invite(uuid) from public, anon;
grant execute on function public.revoke_pet_invite(uuid) to authenticated;

-- Same as 0006_multi_pet.sql plus the invite_revoked error.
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
  inserted integer;
begin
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
$$;
revoke all on function public.accept_pet_invite(text) from public, anon;
grant execute on function public.accept_pet_invite(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Membership changes
-- ---------------------------------------------------------------------------
-- Owner removes a caregiver. Errors: not_owner, cannot_remove_self, member_not_found.
create or replace function public.remove_pet_member(p_pet_id uuid, p_user_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid;
begin
  caller := public.require_pet_owner(p_pet_id);
  if p_user_id = caller then
    raise exception 'cannot_remove_self' using errcode = '22023';
  end if;
  delete from public.pet_members m where m.pet_id = p_pet_id and m.user_id = p_user_id;
  if not found then
    raise exception 'member_not_found' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.remove_pet_member(uuid, uuid) from public, anon;
grant execute on function public.remove_pet_member(uuid, uuid) to authenticated;

-- A caregiver leaves a pet. Errors: not_a_member, owner_must_transfer.
create or replace function public.leave_pet(p_pet_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_role text;
begin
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
$$;
revoke all on function public.leave_pet(uuid) from public, anon;
grant execute on function public.leave_pet(uuid) to authenticated;

-- The owner hands ownership to another member and becomes a caregiver, in one transaction.
-- Errors: not_owner, already_owner, member_not_found.
create or replace function public.transfer_pet_ownership(p_pet_id uuid, p_user_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid;
begin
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
$$;
revoke all on function public.transfer_pet_ownership(uuid, uuid) from public, anon;
grant execute on function public.transfer_pet_ownership(uuid, uuid) to authenticated;

-- ===========================================================================
-- 2. Same-pet references and document integrity
-- ===========================================================================
-- Existing installs: every check below is validated against current rows, so the migration
-- fails (and changes nothing) if a row already breaks one of them.

-- Target of the composite foreign keys.
alter table public.documents add constraint documents_id_pet_key unique (id, pet_id);

-- ON DELETE keeps the 0001_init.sql behavior: lab results go with their document; elsewhere
-- only the document column is cleared (Postgres 15+ column list), never pet_id.
alter table public.lab_results
  drop constraint lab_results_document_id_fkey,
  add constraint lab_results_document_same_pet_fkey
    foreign key (document_id, pet_id) references public.documents (id, pet_id) on delete cascade;
alter table public.diagnoses
  drop constraint diagnoses_source_document_id_fkey,
  add constraint diagnoses_source_document_same_pet_fkey
    foreign key (source_document_id, pet_id) references public.documents (id, pet_id)
    on delete set null (source_document_id);
alter table public.study_orders
  drop constraint study_orders_request_document_id_fkey,
  drop constraint study_orders_result_document_id_fkey,
  add constraint study_orders_request_document_same_pet_fkey
    foreign key (request_document_id, pet_id) references public.documents (id, pet_id)
    on delete set null (request_document_id),
  add constraint study_orders_result_document_same_pet_fkey
    foreign key (result_document_id, pet_id) references public.documents (id, pet_id)
    on delete set null (result_document_id);
alter table public.ai_analyses
  drop constraint ai_analyses_document_id_fkey,
  add constraint ai_analyses_document_same_pet_fkey
    foreign key (document_id, pet_id) references public.documents (id, pet_id)
    on delete set null (document_id);

-- Regimens reach their pet through the medication. security definer: the check must see the
-- rows even where RLS would hide them (a hidden row is still a foreign reference).
create or replace function public.medication_regimens_check_document()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.source_document_id is not null and not exists (
    select 1
    from public.documents d
    join public.medications m on m.pet_id = d.pet_id
    where d.id = new.source_document_id and m.id = new.medication_id
  ) then
    raise exception 'cross_pet_reference' using errcode = '23503';
  end if;
  return new;
end;
$$;
revoke all on function public.medication_regimens_check_document() from public, anon, authenticated;

create trigger medication_regimens_check_document
  before insert or update of source_document_id, medication_id on public.medication_regimens
  for each row execute function public.medication_regimens_check_document();

-- A medication cannot move to another pet: its regimens' documents would then be foreign.
create or replace function public.prevent_pet_id_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.pet_id is distinct from old.pet_id then
    raise exception 'pet_id_immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.prevent_pet_id_change() from public, anon, authenticated;

create trigger medications_pet_id_immutable
  before update of pet_id on public.medications
  for each row execute function public.prevent_pet_id_change();

-- Documents: the file lives under the pet's storage folder (storage RLS is keyed on it) and has
-- one of the bucket's allowed types (0002_documents_mime_types.sql).
alter table public.documents
  add constraint documents_storage_path_pet_check
    check (split_part(storage_path, '/', 1) = pet_id::text),
  add constraint documents_mime_type_check
    check (mime_type in (
      'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'
    ));

-- The file reference is fixed once stored: path, pet and type never change (metadata still can).
create or replace function public.documents_file_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.storage_path is distinct from old.storage_path
     or new.pet_id is distinct from old.pet_id
     or new.mime_type is distinct from old.mime_type then
    raise exception 'document_file_immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.documents_file_immutable() from public, anon, authenticated;

create trigger documents_file_immutable
  before update of storage_path, pet_id, mime_type on public.documents
  for each row execute function public.documents_file_immutable();

-- ===========================================================================
-- 3. Invite tokens consumed at signup; invite-only by default with a first-account bootstrap
-- ===========================================================================
-- New installs: invite_only. 0007_signup_mode.sql already inserted the settings row with the old
-- default, so an existing row (and its mode) is left as it is; see the README to switch modes.
alter table public.app_settings alter column signup_mode set default 'invite_only';

-- One row per invite token that allowed a signup. The primary key also settles two concurrent
-- signups with the same token: the second insert waits for the first transaction and then
-- conflicts. No foreign key to auth.users: the hook runs before the user row exists.
create table public.pet_invite_signups (
  token text primary key references public.pet_invites (token) on delete cascade,
  user_id uuid,
  created_at timestamptz not null default now()
);
alter table public.pet_invite_signups enable row level security;
revoke all on table public.pet_invite_signups from anon, authenticated;
grant select, insert on table public.pet_invite_signups to supabase_auth_admin;
create policy "auth admin reads invite signups" on public.pet_invite_signups
  for select to supabase_auth_admin using (true);
create policy "auth admin records invite signups" on public.pet_invite_signups
  for insert to supabase_auth_admin with check (true);

grant select (id, revoked_at) on table public.pet_invites to supabase_auth_admin;

-- Effective mode for the signup page: invite_only shows as open until the first account exists.
create or replace function public.get_signup_mode()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when coalesce((select signup_mode from public.app_settings where id), 'invite_only') = 'open' then 'open'
    when not exists (select 1 from auth.users) then 'open'
    else 'invite_only'
  end;
$$;
revoke all on function public.get_signup_mode() from public;
grant execute on function public.get_signup_mode() to anon, authenticated;

-- Volatile: it writes pet_invite_signups. Still security invoker: Supabase Auth calls it as
-- supabase_auth_admin, which owns auth.users and has the grants above.
create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $$
declare
  mode text;
  invite_token text := event -> 'user' -> 'user_metadata' ->> 'invite_token';
  pending_user uuid := public.try_uuid(event -> 'user' ->> 'id');
  recorded integer;
  rejected constant jsonb := jsonb_build_object(
    'error', jsonb_build_object('http_code', 403, 'message', 'signup_requires_invite')
  );
begin
  select signup_mode into mode from public.app_settings where id;
  if coalesce(mode, 'invite_only') = 'open' then
    return '{}'::jsonb;
  end if;

  -- Bootstrap: the first account of an install signs up without an invite. The lock makes two
  -- simultaneous first signups run one after the other, so only one of them sees no users.
  perform pg_advisory_xact_lock(hashtext('public.hook_before_user_created:bootstrap'));
  if not exists (select 1 from auth.users) then
    return '{}'::jsonb;
  end if;

  if invite_token is null or not exists (
    select 1
    from public.pet_invites
    where pet_invites.token = invite_token
      and accepted_at is null
      and revoked_at is null
      and expires_at > now()
  ) then
    return rejected;
  end if;

  insert into public.pet_invite_signups (token, user_id)
  values (invite_token, pending_user)
  on conflict (token) do nothing;
  get diagnostics recorded = row_count;
  if recorded = 0 then
    return rejected;
  end if;

  return '{}'::jsonb;
end;
$$;
revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
grant execute on function public.try_uuid(text) to supabase_auth_admin;
