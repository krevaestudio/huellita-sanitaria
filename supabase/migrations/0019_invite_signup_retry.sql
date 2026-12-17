-- An invite link whose signup failed can be used again.
--
-- The hook records the token before Supabase Auth stores the account (0009). When the signup failed
-- after that (for example, the confirmation email could not be sent), the link stayed consumed
-- without an account, and the owner had to create another one. Now the token can be recorded again
-- once a minute has passed, longer than a signup request, if no account has the recorded id.
-- Supabase Auth stores the account with the same id it gives the hook. A record without an id is
-- never reopened. Deleting the account also frees its link while the invite is pending, so a link
-- still allows one account at a time.

grant update (user_id, created_at) on table public.pet_invite_signups to supabase_auth_admin;
create policy "auth admin retries invite signups" on public.pet_invite_signups
  for update to supabase_auth_admin using (true) with check (true);

-- Same as 0018 except for how the token is recorded.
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

  -- A token already recorded is refused, unless that signup never produced its account.
  insert into public.pet_invite_signups as s (token, user_id)
  values (invite_token, pending_user)
  on conflict (token) do update
    set user_id = excluded.user_id, created_at = now()
    where s.created_at < now() - interval '1 minute'
      and s.user_id is not null
      and not exists (select 1 from auth.users u where u.id = s.user_id);
  get diagnostics recorded = row_count;
  if recorded = 0 then
    return rejected;
  end if;

  return '{}'::jsonb;
end;
$$;
