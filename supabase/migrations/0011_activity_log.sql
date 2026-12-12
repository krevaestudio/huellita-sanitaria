-- Activity log: who created, edited or deleted each pet's records. Run once.
--
-- Caregivers can change and delete records, so the owner gets a history of those changes.
-- * Written only by database triggers: every write path is covered and no client can insert,
--   edit or delete entries (no write grants or policies).
-- * Readable only by the pet's owner (RLS with is_pet_owner, 0009_access_and_integrity.sql).
-- * Entries keep the actor's name and the item's label as they were, so they stay readable after
--   the item or the member is gone.
-- * Rows changed or removed by a cascade (results and links of a deleted document, regimens of
--   a deleted medication, everything of a deleted pet, authorship of a deleted account) are not
--   logged one by one: the parent's entry covers them. Deleting the pet deletes its log.

create table public.activity_log (
  id bigint generated always as identity primary key,
  pet_id uuid not null references public.pets (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  -- Member display name, else account email, at the time of the change; null for admin changes.
  actor_name text,
  action text not null
    constraint activity_log_action_check check (action in ('created', 'updated', 'deleted')),
  entity_type text not null
    constraint activity_log_entity_type_check check (entity_type in (
      'pet', 'document', 'medication', 'medication_regimen', 'study_order',
      'lab_result', 'diagnosis', 'ai_analysis'
    )),
  entity_id uuid not null,
  entity_label text,
  created_at timestamptz not null default now()
);
create index activity_log_pet_created_idx on public.activity_log (pet_id, created_at desc, id desc);

alter table public.activity_log enable row level security;
revoke all on table public.activity_log from public, anon, authenticated;
grant select on table public.activity_log to authenticated;

create policy "owner reads activity" on public.activity_log
  for select to authenticated using (public.is_pet_owner(pet_id));

-- security definer: inserts past RLS (callers have no write grant) and reads auth.users emails.
create or replace function public.log_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec record;
  v_action text;
  v_type text;
  v_pet uuid;
  v_label text;
  v_actor uuid := auth.uid();
  v_name text;
  v_key text;
  v_cascade boolean;
begin
  if tg_op = 'INSERT' then
    rec := new;
    v_action := 'created';
  elsif tg_op = 'UPDATE' then
    if new is not distinct from old then
      return null;
    end if;
    -- Deleting a document or an account clears the links to it (on delete set null). When those
    -- are the only changes and the linked rows are gone, it is a cascade, not an edit.
    v_cascade := true;
    for v_key in
      select n.key
        from jsonb_each(to_jsonb(new)) n
       where n.value is distinct from to_jsonb(old) -> n.key
    loop
      if to_jsonb(new) ->> v_key is not null
         or v_key not in ('document_id', 'source_document_id', 'request_document_id', 'result_document_id',
                          'uploaded_by', 'created_by')
         or (v_key in ('uploaded_by', 'created_by')
             and exists (select 1 from auth.users u where u.id = (to_jsonb(old) ->> v_key)::uuid))
         or (v_key not in ('uploaded_by', 'created_by')
             and exists (select 1 from public.documents d where d.id = (to_jsonb(old) ->> v_key)::uuid)) then
        v_cascade := false;
        exit;
      end if;
    end loop;
    if v_cascade then
      return null;
    end if;
    rec := new;
    v_action := 'updated';
  else
    rec := old;
    v_action := 'deleted';
  end if;

  case tg_table_name
    when 'pets' then
      v_type := 'pet';
      v_pet := rec.id;
      v_label := rec.name;
    when 'documents' then
      v_type := 'document';
      v_pet := rec.pet_id;
      v_label := rec.title;
    when 'medications' then
      v_type := 'medication';
      v_pet := rec.pet_id;
      v_label := rec.name;
    when 'medication_regimens' then
      v_type := 'medication_regimen';
      select m.pet_id, m.name into v_pet, v_label from public.medications m where m.id = rec.medication_id;
    when 'study_orders' then
      v_type := 'study_order';
      v_pet := rec.pet_id;
      v_label := rec.title;
    when 'lab_results' then
      v_type := 'lab_result';
      v_pet := rec.pet_id;
      v_label := rec.analyte || ' (' || to_char(rec.sampled_on, 'YYYY-MM-DD') || ')';
      -- Results go with their document (on delete cascade): the document's entry covers them.
      if tg_op = 'DELETE' and rec.document_id is not null
         and not exists (select 1 from public.documents d where d.id = rec.document_id) then
        return null;
      end if;
    when 'diagnoses' then
      v_type := 'diagnosis';
      v_pet := rec.pet_id;
      v_label := rec.name;
    when 'ai_analyses' then
      v_type := 'ai_analysis';
      v_pet := rec.pet_id;
      v_label := coalesce(rec.model, rec.provider::text);
    else
      raise exception 'log_activity: unsupported table %', tg_table_name;
  end case;

  -- The pet or the medication is gone: a cascade from its deletion, covered by its own entry
  -- (a deleted pet takes its whole log with it).
  if v_pet is null or not exists (select 1 from public.pets p where p.id = v_pet) then
    return null;
  end if;

  if v_actor is not null then
    select coalesce(nullif(btrim(pm.display_name), ''), u.email)
      into v_name
      from auth.users u
      left join public.pet_members pm on pm.user_id = u.id and pm.pet_id = v_pet
     where u.id = v_actor;
  end if;

  insert into public.activity_log (pet_id, actor_id, actor_name, action, entity_type, entity_id, entity_label)
  values (v_pet, v_actor, v_name, v_action, v_type, rec.id, v_label);
  return null;
end;
$$;
revoke all on function public.log_activity() from public, anon, authenticated;

-- Deleting a pet deletes its log, so only creations and edits of the pet are recorded.
create trigger log_activity
  after insert or update on public.pets
  for each row execute function public.log_activity();

do $$
declare
  t text;
begin
  foreach t in array array[
    'documents', 'medications', 'medication_regimens', 'study_orders',
    'lab_results', 'diagnoses', 'ai_analyses'
  ] loop
    execute format(
      'create trigger log_activity after insert or update or delete on public.%I
         for each row execute function public.log_activity()', t);
  end loop;
end;
$$;
