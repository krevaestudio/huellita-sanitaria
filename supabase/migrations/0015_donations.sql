-- Public donor list. Donations go to the project's own account (the donate link, see
-- NEXT_PUBLIC_DONATE_URL); platform admins (0014) enter each one by hand, and anyone, signed in or
-- not, can see who donated on /donate. A donor without a name (null) shows as anonymous: enter the
-- name only when the donor agreed to show it.
create table public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_name text check (donor_name is null or (length(btrim(donor_name)) > 0 and length(donor_name) <= 80)),
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  donated_on date not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index donations_donated_on_idx on public.donations (donated_on desc, created_at desc);

-- created_by is always the admin who added the entry, whatever the client sends (and updates
-- cannot change it, see the column grant below).
create or replace function public.donations_set_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_by := auth.uid();
  return new;
end;
$$;
create trigger donations_set_created_by
  before insert on public.donations
  for each row execute function public.donations_set_created_by();

alter table public.donations enable row level security;
revoke all on table public.donations from anon, authenticated;
-- Column grant: who entered each donation (created_by) stays private.
grant select (id, donor_name, amount, currency, donated_on, created_at) on table public.donations to anon, authenticated;
grant insert, delete on table public.donations to authenticated;
-- Updates touch the entry itself only; created_by and created_at stay as recorded.
grant update (donor_name, amount, currency, donated_on) on table public.donations to authenticated;

create policy donations_read on public.donations
  for select to anon, authenticated using (true);
create policy donations_admin_insert on public.donations
  for insert to authenticated with check (public.is_platform_admin());
create policy donations_admin_update on public.donations
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy donations_admin_delete on public.donations
  for delete to authenticated using (public.is_platform_admin());
