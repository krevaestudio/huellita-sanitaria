-- Member labels: owners need to tell caregivers apart before "Make owner" or "Remove".
-- display_name is never set by the app, so the owner sees each member's account email instead
-- (the activity log already shows the owner that same email). Caregivers only see display names,
-- plus their own email, never other members' emails.

create or replace function public.list_pet_members(p_pet uuid)
returns table (user_id uuid, role text, label text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    m.user_id,
    m.role,
    coalesce(
      nullif(btrim(m.display_name), ''),
      case when public.is_pet_owner(p_pet) or m.user_id = auth.uid() then u.email end
    ) as label
  from public.pet_members m
  join auth.users u on u.id = m.user_id
  where m.pet_id = p_pet
    and public.is_pet_member(p_pet)
  order by m.created_at, m.user_id;
$$;

revoke all on function public.list_pet_members(uuid) from public, anon;
grant execute on function public.list_pet_members(uuid) to authenticated;
