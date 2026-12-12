-- Invite-only hardening (follows 0007_signup_mode.sql):
-- 1. One invite token allows one new account: the hook also rejects a token that an existing
--    account already used at signup (auth.users.raw_user_meta_data ->> 'invite_token').
-- 2. A missing settings row fails closed: both functions treat it as 'invite_only'.
-- 3. The settings row cannot be deleted or truncated.
--
-- No index on auth.users ((raw_user_meta_data ->> 'invite_token')): auth.users is owned by
-- supabase_auth_admin and migrations run as postgres (not a superuser and not the owner), so
-- they cannot create indexes there, and the auth schema is managed by Supabase. The lookup only
-- runs for invite_only signups that already carry a valid token, so a scan is acceptable for a
-- self-hosted instance with few users.
--
-- Known limit: two signups with the same token at the exact same moment can both pass, because
-- neither user row exists yet when the other hook runs. The invite itself is still accepted only
-- once (accept_pet_invite).

create or replace function public.get_signup_mode()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select signup_mode from public.app_settings where id), 'invite_only');
$$;
revoke all on function public.get_signup_mode() from public;
grant execute on function public.get_signup_mode() to anon, authenticated;

-- Still security invoker: Supabase Auth calls it as supabase_auth_admin, which owns auth.users
-- and therefore can already read it. The invite is not consumed here.
create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  mode text;
  invite_token text := event -> 'user' -> 'user_metadata' ->> 'invite_token';
begin
  select signup_mode into mode from public.app_settings where id;
  if coalesce(mode, 'invite_only') = 'open' then
    return '{}'::jsonb;
  end if;

  if invite_token is not null
    and exists (
      select 1
      from public.pet_invites
      where pet_invites.token = invite_token
        and accepted_at is null
        and expires_at > now()
    )
    and not exists (
      select 1
      from auth.users
      where users.raw_user_meta_data ->> 'invite_token' = invite_token
    )
  then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object('http_code', 403, 'message', 'signup_requires_invite')
  );
end;
$$;
revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;

-- The settings row must always exist.
create or replace function public.prevent_app_settings_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'app_settings row cannot be deleted';
end;
$$;
revoke execute on function public.prevent_app_settings_delete() from public, anon, authenticated;

create trigger app_settings_no_delete
  before delete on public.app_settings
  for each row execute function public.prevent_app_settings_delete();

create trigger app_settings_no_truncate
  before truncate on public.app_settings
  for each statement execute function public.prevent_app_settings_delete();
