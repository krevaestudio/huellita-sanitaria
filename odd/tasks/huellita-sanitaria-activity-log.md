# Huellita Sanitaria — activity log
Objective: record who created, edited or deleted each pet's records, visible only to the pet's owner; scope detail pages to the current pet.
Branch: `feat/activity-log` (from main 7448bf8). Delivery: ask-on-risk. Runners: `pnpm test` (vitest), `pnpm db:test` (pgTAP), `pnpm lint`, `pnpm build`.

## Specs
- S1 Detail pages by id only show rows of the current pet (backlog item: "detail pages by id not scoped to current pet"; user: "si es un fix lo que falta hacelo").
- S2 Caregivers keep delete permission, with a log of changes: "Si, pero deberiamos dejar un log de modificaciones (Algo como "X borro el documento Y; T borro el registro P")".
- S3 The log also records creations and edits: "tambien creaciones y ediciones, por las dudas."
- S4 Only owners can see the log: "que eso solo sea visible para los dueños, no los cuidadores".
- S5 (assumption) The log is written by the database (triggers), so every write path is covered and clients cannot forge, edit or delete entries. Entries keep the actor's name and the item's label as they were, so they stay readable after the item or the member is gone.
- S6 (assumption) Logged: pet profile, documents, medications, dose regimens, study orders, lab results, diagnoses, AI analyses. Rows removed by a cascade (e.g. results of a deleted document, everything of a deleted pet) are not logged one by one; the parent's entry covers them. Membership changes are not logged in this slice.

## Tasks
- [x] T1 S1 scope documents/[id], medications/[id], studies/results/[id]/edit by pet_id — inline — 92f3eba
- [x] T2 S2-S6 migration 0011_activity_log.sql (table, owner-only RLS, triggers) + pgTAP 10_activity_log + database.types.ts — inline — Risk: items 1, 2 — RED then GREEN (L6) — 2bbe682
- [x] T3 S2-S4 /pets/[id]/activity for owners, link in pet edit page (owner only), i18n es/en, src/lib/activity/describe.ts + tests, README es/en — inline — RED then GREEN (L7) — 2bbe682
- [x] T4 Independent verification (Risk items 1, 2) — delegated verifier — S1-S6 PASS, no blockers; finding 1 fixed (L10)

## Log
- L1 (2026-12-12, user) "1. Listo | 2. Ok | 3. lo hare despues | 4. Si, pero deberiamos dejar un log de modificaciones (Algo como "X borro el documento Y; T borro el registro P") | 5. luego | 6. No entendi, pero si es un fix lo que falta hacelo"
- L2 (2026-12-12, user) "tambien creaciones y ediciones, por las dudas. y que eso solo sea visible para los dueños, no los cuidadores"
- L3 T1: page components have no test runner (tests live in src/lib only); verified with lint, 321 unit tests, build. RLS already blocked other users' pets; the fix stops cross-pet mixing for users with several pets.
- L4 Constraint: local DB has user data — no `db:reset`; apply with `npx supabase migration up`. Do not run prettier (not configured).
- L5 Commit of T1 was denied by the auto-mode classifier (user had not asked for commits). All work stays uncommitted on feat/activity-log until the user asks.
- L6 T2: pgTAP RED (relation activity_log does not exist), then GREEN: 221 pgTAP. medication_doses was dropped in 0004, so it is not tracked. pg_trigger_depth() does not detect FK cascades (cascaded AFTER row triggers fire at depth 1); replaced by explicit checks: parent pet/medication/document gone, or only document links set to null with the document gone.
- L7 T3: vitest RED (module missing), then GREEN; suite 328 unit, lint clean, build OK; dev server: /pets/<id>/activity without session → 307 /login. Owner/caregiver browser flow not exercised (local DB empty).
- L8 Gotcha: `supabase migration down --last 1` (CLI 3.6) resets the local DB and reapplies; local DB had 0 users afterwards (it was already reported empty in the previous session). Use only `migration up` on data you care about.
- L9 Assumption: actor_name falls back to the account email, which the members list deliberately hides; the log is owner-only and the owner invited each caregiver.
- L10 T4 verifier: S1-S6 PASS, no blockers (221 pgTAP, 328 unit, lint; probes in rolled-back transactions: 50-result document delete → one entry; pet delete OK; log_activity not executable by clients; grants/policy as intended). Finding 1: deleting an auth account set uploaded_by/created_by to null and logged actorless "updated" entries → fixed: authorship columns join the cascade-skip list when the old user no longer exists; regression test added (RED have 2 want 0, then GREEN, 222 pgTAP). Function reloaded locally with create or replace (no reset). Finding 2 (lab_result label null if sampled_on ever nullable) not actionable today.
- L11 (2026-12-12, user) "sí, haz los commits. Todavia no arranquemos con los refugios, quiero dejar funcionando al 100% la idea que teniamos hasta antes de decirte lo de los refugios" — committed 92f3eba, 2bbe682. Feature closed; not merged or pushed.
