-- Only one signup can be the invite-free first account of an invite_only install.
--
-- 0009 let a signup through while auth.users was empty, under an advisory lock. Supabase Auth
-- stores the account after the hook's transaction ends, which releases the lock, so a second
-- signup arriving in between still saw no accounts and skipped the invite too. Now the first one
-- leaves a claim in app_settings. The claim lasts a minute, longer than a signup request: if that
-- signup fails after the hook (for example, the email could not be sent), it can be tried again.
--
-- 0016 and 0017 belong to the `shelters` branch: migration numbers are shared by both editions.

alter table public.app_settings add column bootstrap_claimed_at timestamptz;

grant update (bootstrap_claimed_at) on table public.app_settings to supabase_auth_admin;
create policy "auth admin claims the first signup" on public.app_settings
  for update to supabase_auth_admin using (true) with check (true);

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

  -- Bootstrap: the first account of an install signs up without an invite. The update locks the
  -- settings row, so simultaneous first signups run one after the other and only one claims it.
  if not exists (select 1 from auth.users) then
    update public.app_settings
    set bootstrap_claimed_at = now()
    where id and (bootstrap_claimed_at is null or bootstrap_claimed_at < now() - interval '1 minute');
    get diagnostics recorded = row_count;
    if recorded = 0 then
      return rejected;
    end if;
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
