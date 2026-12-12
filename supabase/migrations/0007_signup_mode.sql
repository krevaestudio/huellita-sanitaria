-- Signup modes: 'open' (anyone can sign up) or 'invite_only' (signup needs a valid invite token).
-- Enforced by the Supabase "before user created" auth hook below, so calls straight to the Auth
-- API cannot bypass it. The admin switches modes with SQL:
--   update public.app_settings set signup_mode = 'invite_only';
--   update public.app_settings set signup_mode = 'open';

-- Single-row settings table: the primary key can only be `true`.
create table public.app_settings (
  id boolean primary key default true check (id),
  signup_mode text not null default 'invite_only' check (signup_mode in ('open', 'invite_only'))
);
-- New installs start invite-only; the first account may still sign up (bootstrap, see 0009).
insert into public.app_settings default values;

-- RLS on with no policies for anon/authenticated: clients read the mode via get_signup_mode().
alter table public.app_settings enable row level security;
revoke all on table public.app_settings from anon, authenticated;

-- Current signup mode, readable by anyone (the signup page shows it before login).
create or replace function public.get_signup_mode()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select signup_mode from public.app_settings where id), 'open');
$$;
revoke all on function public.get_signup_mode() from public;
grant execute on function public.get_signup_mode() to anon, authenticated;

-- Auth hook (before_user_created). Supabase Auth calls it as supabase_auth_admin with the
-- pending user; returning {} allows the signup, returning {"error": {...}} rejects it.
-- In invite_only mode the signup metadata must carry `invite_token` of an invite that is not
-- accepted and not expired. The invite is not consumed here: the new user accepts it after
-- signing in (accept_pet_invite).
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
  if coalesce(mode, 'open') = 'open' then
    return '{}'::jsonb;
  end if;

  if invite_token is not null and exists (
    select 1
    from public.pet_invites
    where pet_invites.token = invite_token
      and accepted_at is null
      and expires_at > now()
  ) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object('http_code', 403, 'message', 'signup_requires_invite')
  );
end;
$$;
revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;

-- The hook runs as supabase_auth_admin (security invoker): let it read exactly what it needs.
grant usage on schema public to supabase_auth_admin;
grant select on table public.app_settings to supabase_auth_admin;
grant select (token, accepted_at, expires_at) on table public.pet_invites to supabase_auth_admin;

create policy "auth admin reads settings" on public.app_settings
  for select to supabase_auth_admin using (true);
create policy "auth admin reads invites" on public.pet_invites
  for select to supabase_auth_admin using (true);
