-- Platform admins: the people who run a hosted instance (approve shelters, keep the public
-- donation ledger). There is no UI to grant the role; the operator does it with SQL:
--   insert into public.platform_admins (user_id)
--     select id from auth.users where email = 'admin@example.org';
--   delete from public.platform_admins where user_id = '<uuid>';
create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- RLS on with no policies and no grants: clients only ask is_platform_admin().
alter table public.platform_admins enable row level security;
revoke all on table public.platform_admins from anon, authenticated;

-- True when the caller is a platform admin and, if they turned on a second factor, signed in
-- with it (same rule as pet data, see 0012).
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_satisfied() and exists (
    select 1 from public.platform_admins a where a.user_id = auth.uid()
  );
$$;
revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;
