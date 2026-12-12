-- Huellita Sanitaria — initial schema
-- Apply in the Supabase SQL Editor (or `supabase db push`). Idempotency is not guaranteed: run once.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.document_kind as enum (
  'lab_result', 'imaging', 'prescription', 'consultation',
  'study_request', 'clinical_history', 'certificate', 'other'
);
create type public.diagnosis_status as enum ('suspected', 'active', 'resolved');
create type public.medication_status as enum ('active', 'paused', 'stopped', 'completed');
create type public.dose_status as enum ('given', 'skipped');
create type public.study_order_status as enum ('pending', 'completed', 'cancelled');
create type public.result_flag as enum ('low', 'normal', 'high', 'abnormal');
create type public.ai_provider as enum ('claude', 'chatgpt', 'gemini', 'other');
create type public.ai_mode as enum ('manual', 'mcp', 'api');

-- ---------------------------------------------------------------------------
-- Core tables
-- ---------------------------------------------------------------------------
create table public.pets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  species text not null default 'dog',
  breed text,
  sex text,
  birth_date date,
  weight_kg numeric(5, 2),
  notes text,
  created_at timestamptz not null default now()
);

-- Who can access each pet. Rows are managed by an admin (SQL Editor), not by the app.
create table public.pet_members (
  pet_id uuid not null references public.pets (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  primary key (pet_id, user_id)
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  kind public.document_kind not null default 'other',
  title text not null,
  document_date date,
  issuer text,
  -- Path inside the "documents" storage bucket: <pet_id>/<uuid>-<filename>
  storage_path text not null unique,
  mime_type text,
  extracted_text text,
  notes text,
  uploaded_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index documents_pet_date_idx on public.documents (pet_id, document_date desc);

create table public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  name text not null,
  code text,
  status public.diagnosis_status not null default 'active',
  diagnosed_on date,
  notes text,
  source_document_id uuid references public.documents (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  name text not null,                -- brand / commercial name, e.g. "Trilobech"
  active_ingredient text,            -- e.g. "trilostane"
  strength text,                     -- e.g. "10 mg"
  status public.medication_status not null default 'active',
  prescriber text,
  notes text,
  created_at timestamptz not null default now()
);

-- Dose history: a new row each time the dose or frequency changes.
create table public.medication_regimens (
  id uuid primary key default gen_random_uuid(),
  medication_id uuid not null references public.medications (id) on delete cascade,
  dose text not null,                -- human readable, e.g. "1/4 tablet"
  frequency_hours numeric(5, 2),     -- e.g. 12; null for "as needed"
  schedule_times time[],             -- e.g. {08:00,20:00}
  with_food boolean,
  starts_on date not null,
  ends_on date,                      -- null = open ended
  instructions text,
  source_document_id uuid references public.documents (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on)
);
create index medication_regimens_med_idx on public.medication_regimens (medication_id, starts_on desc);

-- Administration log, shared by both caregivers.
create table public.medication_doses (
  id uuid primary key default gen_random_uuid(),
  medication_id uuid not null references public.medications (id) on delete cascade,
  regimen_id uuid references public.medication_regimens (id) on delete set null,
  scheduled_for timestamptz,
  administered_at timestamptz not null default now(),
  status public.dose_status not null default 'given',
  given_by uuid references auth.users (id) on delete set null default auth.uid(),
  notes text
);
create index medication_doses_med_idx on public.medication_doses (medication_id, administered_at desc);

-- Requested studies, including the ones whose results are not ready yet.
create table public.study_orders (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  title text not null,               -- e.g. "Blood panel + free T4"
  studies text[] not null default '{}',
  requested_on date,
  valid_from date,
  requested_by text,
  instructions text,                 -- e.g. "12 h fast, draw 4 h after T4 dose"
  status public.study_order_status not null default 'pending',
  request_document_id uuid references public.documents (id) on delete set null,
  result_document_id uuid references public.documents (id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

-- One row per measured analyte. Numeric and qualitative values coexist
-- because labs report "1.0 g/L" vs "Negativo", "+" vs "++".
create table public.lab_results (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  document_id uuid references public.documents (id) on delete cascade,
  sampled_on date not null,
  panel text,                        -- e.g. "hemogram", "biochemistry", "urinalysis", "endocrine"
  analyte text not null,             -- name as printed, e.g. "FAS"
  analyte_code text,                 -- normalized key for trends, e.g. "alp"
  value_numeric numeric,
  value_text text,
  unit text,
  ref_low numeric,
  ref_high numeric,
  ref_text text,                     -- e.g. "<65"
  flag public.result_flag,
  method text,
  lab text,
  created_at timestamptz not null default now(),
  check (value_numeric is not null or value_text is not null)
);
create index lab_results_trend_idx on public.lab_results (pet_id, analyte_code, sampled_on);

create table public.ai_analyses (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  document_id uuid references public.documents (id) on delete set null,
  provider public.ai_provider not null,
  model text,
  mode public.ai_mode not null default 'manual',
  prompt text,
  response text not null,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Access control
-- ---------------------------------------------------------------------------
-- security definer avoids recursive RLS evaluation on pet_members.
create or replace function public.is_pet_member(target_pet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pet_members m
    where m.pet_id = target_pet and m.user_id = auth.uid()
  );
$$;
revoke all on function public.is_pet_member(uuid) from public;
grant execute on function public.is_pet_member(uuid) to authenticated;

alter table public.pets enable row level security;
alter table public.pet_members enable row level security;
alter table public.documents enable row level security;
alter table public.diagnoses enable row level security;
alter table public.medications enable row level security;
alter table public.medication_regimens enable row level security;
alter table public.medication_doses enable row level security;
alter table public.study_orders enable row level security;
alter table public.lab_results enable row level security;
alter table public.ai_analyses enable row level security;

-- Pets and memberships: read-only for members; managed by admin.
create policy "members read pet" on public.pets
  for select to authenticated using (public.is_pet_member(id));
create policy "members update pet" on public.pets
  for update to authenticated using (public.is_pet_member(id)) with check (public.is_pet_member(id));
create policy "members read memberships" on public.pet_members
  for select to authenticated using (public.is_pet_member(pet_id));

-- Tables scoped directly by pet_id: full access for members.
do $$
declare t text;
begin
  foreach t in array array['documents', 'diagnoses', 'medications', 'study_orders', 'lab_results', 'ai_analyses']
  loop
    execute format(
      'create policy "members manage %1$s" on public.%1$I for all to authenticated
         using (public.is_pet_member(pet_id)) with check (public.is_pet_member(pet_id))', t);
  end loop;
end $$;

-- Tables scoped through their medication.
create policy "members manage regimens" on public.medication_regimens
  for all to authenticated
  using (exists (select 1 from public.medications m where m.id = medication_id and public.is_pet_member(m.pet_id)))
  with check (exists (select 1 from public.medications m where m.id = medication_id and public.is_pet_member(m.pet_id)));
create policy "members manage doses" on public.medication_doses
  for all to authenticated
  using (exists (select 1 from public.medications m where m.id = medication_id and public.is_pet_member(m.pet_id)))
  with check (exists (select 1 from public.medications m where m.id = medication_id and public.is_pet_member(m.pet_id)));

-- ---------------------------------------------------------------------------
-- Storage: private bucket, first path segment is the pet id
-- ---------------------------------------------------------------------------
-- Storage paths are user-supplied text: cast defensively so a malformed path denies instead of erroring.
create or replace function public.try_uuid(value text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return value::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 26214400) -- 25 MB
on conflict (id) do nothing;

create policy "members read documents" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and public.is_pet_member(public.try_uuid((storage.foldername(name))[1])));
create policy "members upload documents" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and public.is_pet_member(public.try_uuid((storage.foldername(name))[1])));
create policy "members update documents" on storage.objects
  for update to authenticated
  using (bucket_id = 'documents' and public.is_pet_member(public.try_uuid((storage.foldername(name))[1])));
create policy "members delete documents" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and public.is_pet_member(public.try_uuid((storage.foldername(name))[1])));
