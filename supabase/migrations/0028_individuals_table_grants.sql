-- Explicit API privileges for the tables that relied on Supabase's old default grants.
-- Since 2026-05-30, new Supabase projects no longer grant anon, authenticated and service_role
-- access to new tables and sequences in public (changelog 45329). The local stack still does, so
-- without this migration a new hosted project could neither read nor write those tables.
--
-- Tables created since 0011 already revoke and grant their own privileges; the ones from 0001-0009
-- did not. These grants give them what the old default gave through the API (select, insert,
-- update, delete), so a hosted project behaves like the local stack: their RLS policies still decide
-- which rows each role reaches, and none of those policies applies to anon. Tables that revoke
-- every privilege from anon and authenticated (app_settings, pet_invite_signups, platform_admins)
-- stay that way. activity_log_id_seq gets no anon or authenticated grant: only log_activity, a
-- security definer function, inserts into activity_log.
--
-- Already granted on projects that have the old default, so applying it there changes nothing.
-- New tables keep the convention: revoke and grant in the migration that creates them.
--
-- 0021-0027 belong to the shelters edition. Its 0027 gives these same grants plus those of its own
-- tables, so running both, in any order, changes nothing.

grant select, insert, update, delete on table
  public.pets,
  public.pet_members,
  public.pet_invites,
  public.documents,
  public.diagnoses,
  public.medications,
  public.medication_regimens,
  public.study_orders,
  public.lab_results,
  public.ai_analyses
to anon, authenticated;

-- service_role bypasses RLS; the app never uses it, but the old default gave it every table.
grant select, insert, update, delete on table
  public.activity_log,
  public.ai_analyses,
  public.app_settings,
  public.diagnoses,
  public.documents,
  public.donations,
  public.lab_results,
  public.medication_regimens,
  public.medications,
  public.pet_invite_signups,
  public.pet_invites,
  public.pet_members,
  public.pets,
  public.platform_admins,
  public.study_orders
to service_role;

grant usage, select on sequence public.activity_log_id_seq to service_role;
