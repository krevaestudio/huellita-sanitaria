-- Simplify medications: no per-dose logging. A medication records what it is for, and each
-- regimen only its quantity (`dose`, e.g. "1/4"), frequency, dates and free-text instructions.
-- Idempotent: safe to run whether or not 0003 (unique slot index on medication_doses) was applied.

-- Dropping the table also drops its index, RLS policy and foreign keys.
drop table if exists public.medication_doses cascade;
drop type if exists public.dose_status;

alter table public.medications add column if not exists purpose text;

alter table public.medication_regimens
  drop column if exists schedule_times,
  drop column if exists with_food;
