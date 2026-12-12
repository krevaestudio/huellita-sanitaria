# Huellita Sanitaria — Stage 2: multiple pets and caregivers

## Objective
Anyone who self-hosts the app can sign up, create their pets, switch between them and
invite other caregivers, without running SQL by hand.

## Problem / why
The schema is already multi-pet (`pet_id` everywhere, RLS through `is_pet_member`), but
pets and memberships can only be created in the SQL Editor, there is no signup, and
`getCurrentPet` loads the first pet the user can see.

## Decisions
- Signup: email/password with `supabase.auth.signUp`; email confirmation follows the
  Supabase project setting (self-hosters decide). Login page links to signup.
- Pet creation goes through a `security definer` RPC `create_pet(...)` that inserts the
  pet and the creator's `pet_members` row atomically (no direct insert policy on pets).
- Current pet: stored in a cookie (`current_pet_id`), validated against membership on
  every request; falls back to the first pet; users with no pets go to `/pets/new`.
- Invites: shareable link with a random token (no email service needed). Table
  `pet_invites` (pet_id, token, created_by, expires_at, accepted_by, accepted_at);
  RPCs `create_pet_invite(pet_id)` and `accept_pet_invite(token)`. All members are equal.
- Pet form fields: type (species list from stage 1), breed, name, sex, birth date,
  weight, notes.

## Scope
- Migration `0006_multi_pet.sql` (RPCs, invites table, RLS).
- Signup page and action.
- Create and edit pet pages; onboarding redirect when the user has no pets.
- Pet switcher in the app layout; `getCurrentPet` honors the cookie.
- Invite: create link (pet settings) and accept page (`/invite/[token]`).

## Out of scope
- Removing members, roles, email invites, account deletion (backlog).

## Constraints
- Next.js 16.4.6 + Supabase; no paid services. UI copy es/en through i18n; technical
  artifacts in English. Keep current colors/typography and formal Spanish.
- No local Supabase (no Docker): SQL cannot be executed here; it gets a structural review
  and must be applied to a test Supabase project before publishing.

## Delivery
Forecast ~1,200 authored changed lines across tasks. The user merges feature branches
directly into main (no PRs); branch `feat/stage-2-multi-pet` is based on
`feat/stage-1-generic`.

## Tasks
- [x] T1 Migration 0006: create_pet, pet_invites, create/accept invite RPCs, RLS (route: delegated, writer trigger) — commit 57ff37e
- [x] T2 Signup page + action, link from login (route: delegated; proxy fix inline) — commits 6392e90, see proxy fix below
- [x] T3 Create/edit pet pages + onboarding redirect when no pets (route: delegated) — commit 88dadc3
- [x] F1 Harden 0006 after independent review (route: delegated) — see Progress
- [x] T4 Current pet cookie + switcher in layout (route: delegated) — see Progress
- [x] T5 Invite link creation + accept page (route: delegated) — see Progress

## Acceptance criteria
- A new user can sign up, create a pet, and land on its dashboard.
- A user with two pets can switch; every section shows only the selected pet's data.
- A cookie with a pet id the user is not a member of is ignored.
- An invite link adds the accepting user as a member once; expired or used tokens fail.
- `pnpm test`, `pnpm lint`, `pnpm build` pass.

## Progress / evidence
- Branch: feat/stage-2-multi-pet (from feat/stage-1-generic at c033f4c).
- T1 (57ff37e): RED/GREEN exception (no runnable database here; no Docker). Structural self-review:
  all three functions are `security definer` with `search_path = ''`, check `auth.uid()`, use
  schema-qualified names, revoke execute from public/anon and grant to authenticated;
  `pet_invites` has RLS with a member-only select policy and no write policies; invite tokens are
  64 hex chars from two `gen_random_uuid()` (no pgcrypto dependency); `accept_pet_invite` locks
  the invite row (`for update`) and raises `invite_not_found` / `invite_used` / `invite_expired`.
  Decision: a caller who is already a member gets the pet id back without consuming the invite.
  Types updated by hand. `pnpm test` 24 files / 208 passed; `pnpm lint` clean; `pnpm build` passed.
  Migration not applied to any database yet.
- T2 (6392e90): `parseSignup` tests RED (module missing) then GREEN (5 tests). Signup page and
  action (`supabase.auth.signUp`; no session returned -> "check your email", session -> `/`);
  login <-> signup links; password field with show/hide extracted to `src/app/login/password-field.tsx`.
  `pnpm test` 25 files / 213 passed; `pnpm lint` clean; `pnpm build` passed.
  Pending: `PUBLIC_PATHS` lives in `src/lib/supabase/proxy.ts` (outside the authorized edit
  surface, which named `src/proxy.ts`); `/signup` must be added there (and authenticated users on
  `/signup` redirected to `/`). Email confirmation links land on the Site URL without a code
  exchange route: the account is confirmed and the user signs in manually (copy says so).
- T3 (88dadc3): `parsePetForm` tests RED (module missing) then GREEN (7 tests). `/pets/new`
  (RPC `create_pet`, onboarding copy when the user has no pets) and `/pets/[id]/edit` (RLS update);
  `getCurrentPet` redirects to `/pets/new` when the user has no pets; "Edit" link on the dashboard.
  Sex is a select (male/female/not specified); a legacy free-text value stays selectable and valid.
  `pnpm test` 26 files / 220 passed; `pnpm lint` clean; `pnpm build` passed.

- T2 closure (parent, inline): `/signup` added to `PUBLIC_PATHS` in `src/lib/supabase/proxy.ts`;
  authenticated users on `/signup` go to `/`. `pnpm test` 220 passed; `pnpm lint` clean; `pnpm build` passed.
- F1 (review fix, 0006 edited in place; not applied anywhere yet): `accept_pet_invite` inserts
  with `on conflict (pet_id, user_id) do nothing` and consumes the invite only when a row was
  inserted (`get diagnostics`), so concurrent accepts of two invites for one pet no longer hit
  23505. `create_pet` raises `invalid_species` (22023) for null/unsupported species. `pets` gets
  `not valid` length checks (name 1-200, breed <= 100, notes <= 2000; TS limits aligned in
  `src/lib/pets/form.ts`, inputs get `maxLength`). Sex is enforced by a trigger, not a check:
  Postgres rechecks the whole row on every update even for `not valid` constraints, which would
  block editing any pet that still holds a legacy free-text sex (T3 decision keeps it valid);
  the trigger rejects only inserted or changed values outside male/female (`invalid_sex`, 23514).
  `is_pet_member` execute revoked from anon. RED: limit test failed (exports missing), GREEN 8/8.
  SQL: RED/GREEN exception (no database), structural self-review. `pnpm test` 26 files / 221
  passed; `pnpm lint` clean; `pnpm build` passed.
- T4: `selectCurrentPet` (pure, `src/lib/pets/current.ts`) tests RED (module missing) then GREEN
  (4 tests: cookie+member, cookie+not member, no cookie, no pets). `getCurrentPet` loads every pet
  the user belongs to under RLS (memoized per request with React `cache`) and picks the cookie pet
  or the first; `getPetChoices` feeds the header switcher without redirecting (the layout also
  wraps `/pets/new`). `selectPet` form action checks uuid + membership (RLS select), sets the
  httpOnly/lax/1-year `current_pet_id` cookie and redirects to `/`; `createPet` sets it to the new
  pet. Switcher (`src/app/(app)/pet-switcher.tsx`, behind Suspense): pet name, native select +
  "Switch" button with 2+ pets (works without JS), "Add pet" link.
  Section audit: every list/dashboard query (dashboard, documents, medications, studies, analyte
  history, new document/medication/result, extraction save) scopes by `pet.id` from
  `getCurrentPet`. Detail/edit pages and mutations addressed by row id (`documents/[id]`,
  `medications/[id]`, `studies/results/[id]/edit`, document/medication/study actions by id) are
  scoped by RLS only: a member can open another of their pets' records by URL regardless of the
  switcher (no data leak; follow-up if strict per-pet scoping is wanted).
  `pnpm test` 27 files / 225 passed; `pnpm lint` clean; `pnpm build` passed.
- T5: `safeNextPath` (`src/lib/auth/next-path.ts`) tests RED (module missing) then GREEN (4 tests:
  relative paths kept; missing/non-string, absolute, protocol-relative, backslash and
  control-character values fall back to `/`). Invite helpers (`src/lib/pets/invites.ts`: token
  format, RPC error mapping, request origin from forwarded/host headers, URL) RED then GREEN
  (8 tests). Edit pet page gets a "Caregivers" section: members (display name or "Caregiver", "You"
  marker; emails are in auth.users and not exposed) and "Create invite link" (`createInvite` ->
  `create_pet_invite`, full URL + copy button + expiry in the browser's time zone). `/invite/[token]`
  (public in the proxy): signed out -> sign-in/sign-up links with `next=/invite/<token>`; signed in
  -> accept (`accept_pet_invite`), sets `current_pet_id`, redirects to `/`; `invite_not_found` /
  `invite_used` / `invite_expired` mapped to copy. Login and signup carry `next` (hidden field and
  the links between them) and redirect only to `safeNextPath(next)`; the proxy sends an already
  signed-in user on `/login`/`/signup` to the same safe `next`.
  Limitation: with email confirmation on, signup shows "check your email" and the `next` is not
  kept through the confirmation link; the invitee signs in from the invite link again.
  `pnpm test` 29 files / 237 passed; `pnpm lint` clean; `pnpm build` passed.
- Backlog: auth callback route for email confirmation links (code exchange).

## Next step
Point the app at the local stack (`pnpm db:start`; API http://127.0.0.1:54321, Studio
http://127.0.0.1:54323) and walk the acceptance criteria end to end (signup, create pet, switch,
invite accept/used/expired); then merge into main.

## Second independent verification (0fd6822..57dc8d6, after native review was declined)
- No blockers. Fixed inline by the parent: `safeNextPath` now normalizes with the URL parser so
  `/..//evil.com`-style dot segments fall back to `/` (RED: 2 new tests failed; GREEN: all pass);
  `pets_name_length_check` uses `btrim(name)`. `pnpm test` 239 passed; `pnpm lint` clean; `pnpm build` passed.
- Stage 3 backlog: build invite URLs from a configured `SITE_URL` instead of request headers
  (headers only as dev fallback); document open signup.

## Added tasks: local Supabase (user-authorized 2026-12-12)
Docker is available now, so the stage closes against a local Supabase stack instead of a cloud
test project (cloud project postponed by the user until the app is more mature).
- [x] T6 Supabase CLI setup: `supabase` devDependency, `supabase/config.toml`, local start,
      migrations 0001–0006 apply cleanly with `supabase db reset` (route: delegated) — commit 3392ca8
- [x] T7 pgTAP database tests in `supabase/tests/` for RLS isolation, create_pet, invites, limits;
      `supabase test db` passes (route: delegated) — commit 4acfee8

### T6/T7 evidence
- T6 (3392ca8): `supabase` 3.6.0 devDependency; scripts `db:start`, `db:stop`, `db:reset`,
  `db:test`. CLI 3.x `supabase init` writes `supabase/config.jsonc` (not `config.toml`; same role),
  project_id `huellita-sanitaria`; realtime, edge runtime, analytics and seeding disabled (no seed
  file); auth, rest, storage, studio, db kept. `supabase/.gitignore` keeps `.temp`, `.branches`
  and `.env*` files out; the generated `supabase/README.md` was not kept. No migration changes were
  needed: `pnpm db:start` and `pnpm db:reset` apply 0001, 0002, 0004, 0005, 0006 cleanly.
  Types: `supabase gen types typescript --local` compared with the hand-written file by a
  type-level equality check. Only real drift fixed: `pets.Insert.species` is required (0005
  dropped the default). Kept hand-written on purpose: `create_pet` optional args accept null
  (generator types them `?: string`; `src/app/(app)/pets/actions.ts` passes null, so swapping in
  the generated file breaks `tsc`), `try_uuid` returns `string | null`; generated
  `graphql_public`, `Relationships`, `Constants` omitted.
- T7 (4acfee8): `supabase/tests/01_rls_isolation.test.sql` (36), `02_create_pet.test.sql` (22),
  `03_invites.test.sql` (18); users simulated with `set local role` + `request.jwt.claims`.
  RED: tests went green on the first run, so the local DB was weakened temporarily (invites select
  policy opened to all authenticated users, `pets_check_sex` trigger dropped): `pnpm db:test`
  failed ("B cannot select pet A invites", "unknown sex is rejected on insert", "changing sex to
  an unknown value is rejected"); `pnpm db:reset` restored it; GREEN: 3 files / 76 tests pass.
  `pnpm test` 29 files / 239 passed; `pnpm lint` clean; `pnpm build` passed.
