-- Names of the accounts, so the people who share a pet can tell who is who. A caregiver never sees
-- the owner's email (0013), and without a name there was nothing else to show.
-- The name belongs to the account, not to each pet: pet_members.display_name was never set by the
-- app and stays as a fallback for installations that filled it by hand.
--
-- The same file is in both editions. It only uses objects from 0001-0020, so it can run before or
-- after the ones of the shelters edition.

create table public.account_names (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null
    check (name = btrim(name) and char_length(name) between 1 and 60 and name !~ '[[:cntrl:]]')
);

-- Only the functions below reach it: they return a name to its owner and to the people of a pet.
alter table public.account_names enable row level security;
revoke all on table public.account_names from public, anon, authenticated;
grant select, insert, update, delete on table public.account_names to service_role;

-- Error: invalid_name.
create function public.set_my_name(p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(p_name);
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  perform public.require_mfa();
  if v_name is null or char_length(v_name) not between 1 and 60 or v_name ~ '[[:cntrl:]]' then
    raise exception 'invalid_name';
  end if;
  insert into public.account_names (user_id, name) values (auth.uid(), v_name)
  on conflict (user_id) do update set name = excluded.name;
end;
$$;

-- Null when the caller has not set one.
create function public.get_my_name()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_mfa();
  return (select n.name from public.account_names n where n.user_id = auth.uid());
end;
$$;

revoke all on function public.set_my_name(text) from public, anon;
revoke all on function public.get_my_name() from public, anon;
grant execute on function public.set_my_name(text) to authenticated;
grant execute on function public.get_my_name() to authenticated;

-- Adds name and email to 0013's version, and lists the owner first. The email rule is unchanged:
-- the owner sees everyone's, a caregiver only their own. `label` stays for the app version
-- deployed before this one. New columns need a new function: "create or replace" cannot add them.
drop function public.list_pet_members(uuid);
create function public.list_pet_members(p_pet uuid)
returns table (user_id uuid, role text, label text, name text, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select l.user_id, l.role, coalesce(l.name, l.email), l.name, l.email
  from (
    select
      m.user_id,
      m.role,
      m.created_at,
      coalesce(n.name, nullif(btrim(m.display_name), '')) as name,
      case when public.is_pet_owner(p_pet) or m.user_id = auth.uid() then u.email::text end as email
    from public.pet_members m
    join auth.users u on u.id = m.user_id
    left join public.account_names n on n.user_id = m.user_id
    where m.pet_id = p_pet
      and public.is_pet_member(p_pet)
  ) l
  order by (l.role = 'owner') desc, l.created_at, l.user_id;
$$;

revoke all on function public.list_pet_members(uuid) from public, anon;
grant execute on function public.list_pet_members(uuid) to authenticated;
