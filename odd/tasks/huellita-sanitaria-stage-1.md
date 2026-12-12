# Huellita Sanitaria — Stage 1: generic, any-species app

## Objective
Turn the single-pet app into a generic, open-source, self-hosted pet health record
called "Huellita Sanitaria". The poodle icon stays (dedication to the original pet).

## Problem / why
The code was built for one dog: app name, copy, extraction prompt and schema
defaults assume a specific dog and Spanish only.

## Scope (stage 1)
- Branding: app name "Huellita Sanitaria" in i18n, metadata, package name, migration header.
- Language: Spanish and English selectable per deployment (`NEXT_PUBLIC_APP_LOCALE`, `es` default), `<html lang>` follows it.
- Species: a typed species list (dog, cat, bird, rabbit, rodent, ferret, reptile, other)
  with es/en labels; new migration drops the `'dog'` default and constrains values;
  `getCurrentPet` and the dashboard expose species and breed; the extraction prompt
  uses the pet's species instead of "a dog".

## Out of scope (later stages)
- Stage 2: signup, create pet form (type/species + breed + existing fields), pet switcher, invite members.
- Stage 3: LICENSE, `.env.example`, Supabase CLI migrations, README for self-hosters with a dedication.
- Stage 4: AI analyses side by side, evolution charts, MCP connector.

## Constraints
- Next.js 16 + Supabase; no paid AI APIs. Technical artifacts in English; UI copy es/en.
- Keep existing formal Spanish ("usted") tone and current colors/typography.

## Tasks
- [x] T1 Branding + locale selection (route: delegated, writer trigger: 2+ non-trivial files) — commit 75d0b4c
- [x] T2 Species model + species-aware prompt and dashboard (route: delegated, writer trigger) — commit c7ca7ec

## Acceptance criteria
- No "Duque" string in src/ or migrations; app name is "Huellita Sanitaria".
- `NEXT_PUBLIC_APP_LOCALE=en` renders English and `lang="en"`; unset renders Spanish.
- Species stored only from the allowed list; prompt mentions the pet's species.
- `pnpm test`, `pnpm lint`, `pnpm build` pass.

## Progress / evidence
- Repo: github.com/krevaestudio/huellita-sanitaria (private), initial snapshot 8a70b6d.
- Branch: feat/stage-1-generic.

- T1 (75d0b4c): `resolveLocale` test RED (module missing) then GREEN (4 tests);
  `pnpm test` 23 files / 201 tests passed; `pnpm lint` clean; `pnpm build` passed on retry
  (first run stopped on a Next.js security-advisory notice, unrelated to this change; Next upgrade not done).
  `grep -ri duque src supabase package.json` returns nothing.
- T2 (c7ca7ec): species/prompt tests RED (missing `./species` module; 2 prompt assertions failed on "de un perro")
  then GREEN (11 tests); `pnpm test` 24 files / 208 tests passed; `pnpm lint` clean; `pnpm build` passed on retry
  (same Next.js security-advisory stop on the first run). Migration 0005 not applied to a database here.
- Follow-up outside T1/T2 edit surface: `src/lib/medications/dates.ts:1-2` hardcodes `America/Argentina/Buenos_Aires`
  as "the dog's home time zone"; make it configurable per deployment (stage 3, self-hosting).
- Review assessment (8a70b6d..7d03ab2): risk medium (package.json), 275 lines, `review_due` false (`under_budget`);
  stays pending in the slice.

## Next step
Apply `supabase/migrations/0005_species.sql`; then stage 2.
