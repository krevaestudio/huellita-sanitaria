# Huellita Sanitaria — Stage 3: ready to publish as open source

## Objective
Make the repository publishable: license, attribution rules for forks, a link to the source,
and a README that lets anyone understand, install and contribute.

## Decisions (user, 2026-12-12)
- License: GNU AGPL-3.0-or-later. Copyleft also for network use: any hosted fork must publish
  its source under the same license.
- Additional terms under AGPL section 7, in `NOTICE.md` and referenced from the README:
  - 7(b): forks/copies/modified versions must preserve the attribution "Based on Huellita
    Sanitaria — https://github.com/krevaestudio/huellita-sanitaria" (and its dedication to
    Duque) in the app's About page / Appropriate Legal Notices and in the README.
  - 7(c): modified versions must be marked as changed and must not present themselves as the
    original.
  - 7(e): no rights to use the name "Huellita Sanitaria" or the poodle logo as the name/brand of
    a modified version, except to state the origin.
- About page: new section about license and copies, a fixed link to the original repository,
  and a "source code of this installation" link (`NEXT_PUBLIC_SOURCE_URL`, defaults to the
  original repo) so forks can satisfy AGPL section 13 without removing the attribution.
- README in Spanish (`README.md`, default since T10) and English (`README.en.md`): about + dedication, features,
  stack, local setup with Supabase CLI, cloud deploy (Supabase + Vercel), environment variables,
  migrations, tests, security notes (open signup, RLS), AI extraction without paid APIs,
  license and fork rules, contributing.
- `.env.example` is not created: the user's tool rules block writing `.env.*` files; env vars
  are documented in the README instead.

## Tasks
- [x] T1 LICENSE (official AGPL-3.0 text), NOTICE.md with section 7 terms, package.json license (route: delegated) — commit 0153caa
- [x] T2 About: license/copies section, original repo link, NEXT_PUBLIC_SOURCE_URL (route: delegated) — commit 871bcd7
- [x] T3 README.md + README.es.md (route: delegated) — commit `docs(readme): rewrite README for self-hosters in English and Spanish`
- [x] T4 Configurable time zone (`NEXT_PUBLIC_APP_TIME_ZONE`, default America/Argentina/Buenos_Aires, validated) (route: delegated) — commit 6eee94b
- [x] T5 Invite links built from `NEXT_PUBLIC_SITE_URL` when set; request headers only as fallback (route: delegated) — commit 6df211b
- [x] T6 `@types/node` aligned with Node 24 and vitest peer range (route: delegated) — commit d7e9762
- [x] T7 Invite-only signup mode: DB setting + Supabase "before user created" auth hook that requires a valid invite token unless signup is open (route: delegated) — commits 6909384 (feature), d13eb71 (READMEs)
- [ ] T8 Donations section (pending user decision on platform)
- [x] T11 Harden invite-only signup after independent verification: one account per invite token, missing settings row fails closed, settings row cannot be deleted; new migration 0008 applied with `supabase migration up` (no `db:reset`: the user has local test data) (route: delegated) — commit 0ccfa8d
- [x] T9 One shared content width (~72rem) for header, app pages and About; login/signup stay narrow cards (user, 2026-12-12) (route: delegated) — commit 96720d1
- [x] T10 Spanish README as default: README.md = Spanish, README.en.md = English (user, 2026-12-12) (route: delegated) — commit `docs(readme): make the Spanish README the default`

## Decisions for T4-T7 (2026-12-12)
- Repo private until 2026-12-17, when the user asked to make it public; the initial "Duque AI" snapshot stays in history on purpose (user).
- Signup modes: `open` (default) or `invite_only`, stored in the database
  (`public.app_settings`), enforced server-side by a Postgres `before_user_created` auth hook
  so direct Auth API calls cannot bypass it. In `invite_only`, signup needs a valid, unused,
  unexpired invite token passed in the signup metadata; the signup page reads it from `next`
  (`/invite/<token>`). Documented in both READMEs.

## Acceptance criteria
- LICENSE is the unmodified official AGPL-3.0 text; NOTICE.md states the section 7 terms.
- About shows attribution, original repo link and source link; works signed out.
- README covers every item above and matches the real scripts and env vars.
- `pnpm test`, `pnpm lint`, `pnpm build` pass.

## Progress / evidence
- Branch: feat/stage-3-open-source (from feat/ui-header-tuteo at 4fdae0b).

### T1–T3 evidence
- T1 (0153caa): `LICENSE` downloaded unmodified from https://www.gnu.org/licenses/agpl-3.0.txt
  (661 lines, starts "GNU AFFERO GENERAL PUBLIC LICENSE / Version 3, 19 November 2007", ends with
  the "How to Apply" appendix; sha256 0d96a4ff…abcb0). `NOTICE.md`: copyright, AGPL short header,
  section 7 terms 7(b) attribution + dedication + `public/duque.webp`, 7(c), 7(e).
  `package.json` `"license": "AGPL-3.0-or-later"`. Test-first not applicable (legal text).
  `pnpm test` 30 files / 248 passed; `pnpm lint` clean; `pnpm build` passed.
- T2 (871bcd7): `src/lib/project.ts` (`ORIGINAL_REPO_URL`, `LICENSE_URL`, `resolveSourceUrl`).
  RED: `src/lib/project.test.ts` failed (module missing); GREEN: 7 tests (unset, empty/blank,
  https, http + trim, javascript:/ftp:/data: and non-URL fallbacks). About: new "Licencia y copias"
  / "License and copies" section and a links nav (original project, source of this installation,
  AGPL-3.0 license) with `target="_blank" rel="noopener noreferrer"`, `ExternalLink` aria-hidden and
  a screen-reader "opens in a new tab" note. `pnpm test` 31 files / 255 passed; `pnpm lint` clean;
  `pnpm build` passed (`/about` static). `curl http://localhost:3100/about` signed out: 200, two
  links to the original repo URL, one to `/blob/main/LICENSE`, "Licencia y copias" present.
- T3: README.md (English) and README.es.md (Spanish, tú), cross-linked; old Spanish single-pet
  README replaced. Every `pnpm` command named exists in `package.json` scripts; every env var
  named (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `NEXT_PUBLIC_APP_LOCALE`, `NEXT_PUBLIC_SOURCE_URL`) is read in `src/`. Local keys come from
  `npx supabase status -o env` (`API_URL`, `PUBLISHABLE_KEY`; CLI 3.6 prints JSON by default).
  Status labels checked against i18n. `pnpm test` 31 / 255 passed; `pnpm lint` clean;
  `pnpm build` passed.
- Native review: not run by the writer (parent owns RDD).

### T4–T7 evidence (branch feat/stage-3-config)
- T4 (6eee94b): `src/lib/config/time-zone.ts` (`DEFAULT_TIME_ZONE`, `resolveTimeZone`, validated
  with `Intl.DateTimeFormat`); `dates.ts` reads `process.env.NEXT_PUBLIC_APP_TIME_ZONE` (direct
  access so Next inlines it). RED: module missing; GREEN: 3 tests. Existing date tests unchanged
  and green. `pnpm test` 32 files / 258 passed; lint clean; build passed.
- T5 (6df211b): `resolveSiteUrl` (bare http(s) origin only; trailing slash trimmed; path, query,
  hash, credentials or other protocols → null) and `inviteOrigin(siteUrl, headers)`;
  `requestOrigin` now only accepts `http`/`https` from `X-Forwarded-Proto`. `createInvite` uses
  `NEXT_PUBLIC_SITE_URL`. RED: 6 failing tests; GREEN: 14 in the file. `pnpm test` 32 / 264
  passed; lint clean; build passed.
- T6 (d7e9762): `@types/node` ^20 → ^24.19.5 (installed Node v24.12.0). `pnpm peers check`: "No
  peer dependency issues found" (before: unmet `@types/node`, vitest wants ^22 || >=24). No
  `engines` added: vitest 5 accepts Node ^22.12 || ^24 || >=26 and Next 16.4.6 needs >=20.9, so
  Node 24 is not required in practice. test/lint/build green.
- T7 (6909384): migration `0007_signup_mode.sql` (`app_settings` single row, RLS on, revoked
  from anon/authenticated; `get_signup_mode()` security definer for anon/authenticated;
  `hook_before_user_created(jsonb)` security invoker, execute only for `supabase_auth_admin`,
  which gets usage on `public`, select on `app_settings` and on `pet_invites(token, accepted_at,
  expires_at)`, plus select policies for that role). Rejection:
  `{"error":{"http_code":403,"message":"signup_requires_invite"}}`. Config key
  `auth.hook.before_user_created` (enabled + `pg-functions://postgres/public/hook_before_user_created`),
  taken from the CLI 3.x template comment in `config.jsonc` and the Supabase hook docs; stack
  restarted, auth container shows `GOTRUE_HOOK_BEFORE_USER_CREATED_ENABLED=true`.
  App: `src/lib/auth/invite-token.ts` (`inviteTokenFromNext`, `isSignupRequiresInvite`,
  `parseSignupMode`; RED then 7 tests); signup action sends `options.data.invite_token`; page
  streams `get_signup_mode()` behind Suspense into `SignupGate` (invite-only notice without an
  invite `next`); es/en copy. pgTAP `04_signup_mode.test.sql` (18 tests; RED: table missing).
  The test role cannot `set role supabase_auth_admin`, so its grants are asserted with
  `has_*_privilege` and the real call is covered end to end.
  E2E against local Auth (`POST /auth/v1/signup`): invite_only without token → 403
  `signup_requires_invite`; unknown token → 403; valid token → 200 with session; open → 200.
  Mode reset to `open`, test users/pet deleted. Dev server `/signup`: open shows form;
  invite_only shows "Registro solo con invitación"; invite_only with `next=/invite/<token>` shows
  form. `pnpm db:reset` ok; `pnpm db:test` 4 files / 94 PASS; `pnpm test` 33 / 271 passed; lint
  clean; build passed; `pnpm peers check` clean.
- READMEs (d13eb71): env table (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_TIME_ZONE`), "Signup
  modes" / "Modos de registro" section, migration list with `0007`, limitations updated.
- Native review: not run by the writer (parent owns RDD).

## Next step
Parent review of T4–T7. T8 waits for the donations platform decision.

### T9–T10 evidence (2026-12-12)
- T9 (96720d1): `@theme { --container-content: 72rem; }` in `globals.css` generates
  `max-w-content` (compiled `.max-w-content{max-width:var(--container-content)}` in `.next/static`).
  Used by the app header row, nav row, app `<main>` and the About card. Kept as they are: auth cards
  `max-w-sm` (login, signup, invite; approved exception), dedication text `max-w-[28rem]`, pet menu and
  truncation widths, results table `max-w-full`. Firefox headless at 1920x1080: About card spans
  x≈384–1536 (1152px, centered); 360x800 unchanged (full width with padding). While the dev server was
  running, Turbopack kept serving stale Tailwind CSS (still `max-w-4xl`, no `max-w-content`) until
  `globals.css` content changed; touching it did not help. Production build was correct.
  `pnpm test` 33 files / 271 tests passed; `pnpm lint` clean; `pnpm build` OK.
- T10: `git mv README.md README.en.md`, `git mv README.es.md README.md`; language links swapped
  (README.md -> README.en.md "English"; README.en.md -> README.md "Español"). NOTICE.md says "README"
  generically (no change). Historical T3 entries keep their original file names.

### T11 evidence (0ccfa8d, 2026-12-12)
- Migration `0008_signup_hardening.sql` (0007 untouched): `get_signup_mode()` and
  `hook_before_user_created(jsonb)` replaced with the same signatures, `security definer` /
  invoker and `search_path = ''` as before; revokes/grants re-applied. Missing settings row now
  coalesces to `invite_only` in both. In `invite_only` the hook also rejects a token already present
  in `auth.users.raw_user_meta_data ->> 'invite_token'`; the invite is still not consumed.
  `supabase_auth_admin` owns `auth.users`, so no new grant was needed. Triggers
  `app_settings_no_delete` (before delete, row) and `app_settings_no_truncate` (before truncate)
  raise `app_settings row cannot be deleted`.
- No expression index on `auth.users`: the table is owned by `supabase_auth_admin` and migrations
  run as `postgres` (not superuser, not owner), so they cannot create it; the lookup only runs for
  invite_only signups with an otherwise valid token. Known limit (documented in the migration): two
  simultaneous signups with one token can both pass; acceptance is still once.
- pgTAP `05_signup_hardening.test.sql` (11 tests). The missing-row fallback is tested by
  `alter table public.app_settings disable trigger user` + delete inside the rolled-back test
  transaction (the column is `not null`, so a NULL update is not possible). RED before 0008: 6/11
  failed (token reuse, delete, truncate, row count, both fallbacks). GREEN after.
- `npx supabase migration up`: applied only `0008_signup_hardening.sql`. `pnpm db:test`: 5 files /
  105 PASS. `pnpm test`: 33 files / 271 passed. `pnpm lint` clean. `pnpm build` OK.
- E2E against local Auth (`POST /auth/v1/signup`, invite_only, one fresh invite): first signup 200,
  second signup with the same token 403. Temporary rows removed, mode back to `open`.
- Local data: `public.pets` 0 / `auth.users` 0 before and after (the DB was already empty before T11).
- READMEs: one account per invite link, fail-closed row, admin-created users need `invite_token`
  in metadata (or switch mode temporarily), `NEXT_PUBLIC_*` applied at build time; migration lists
  gain `0008`.
- Native review: not run by the writer (parent owns RDD).
