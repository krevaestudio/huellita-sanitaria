-- The adoption links of someone who is no longer an admin of the organization are revoked, so they
-- leave the pending list and do not let anyone sign up in an invite-only instance (0019).
-- check_adoption_invite (0023) still checks the creator: a link being created at that moment is not
-- seen here.
create or replace function public.revoke_former_admin_links()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin' and (tg_op = 'DELETE' or new.role <> 'admin') then
    update public.pet_invites i
    set revoked_at = now()
    from public.pets p
    where p.id = i.pet_id and p.organization_id = old.organization_id and i.adoption
      -- Null when the account was deleted.
      and (i.created_by = old.user_id or i.created_by is null)
      and i.accepted_at is null and i.revoked_at is null;
  end if;
  return null;
end;
$$;
revoke all on function public.revoke_former_admin_links() from public, anon, authenticated;
create trigger revoke_former_admin_links after delete or update of role on public.organization_members
  for each row execute function public.revoke_former_admin_links();
