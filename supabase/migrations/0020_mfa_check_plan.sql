-- The second factor check runs once per row in every pet policy (through is_pet_member and
-- is_pet_owner). As an sql function called from another sql function it was planned again for each
-- row: reading 1000 lab results took about 220 ms, most of it planning. plpgsql keeps the plan for
-- the session, which takes it to about 50 ms. The condition is the same as in 0012.
create or replace function public.mfa_satisfied()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = auth.uid() and f.status = 'verified'
    );
end;
$$;
