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
- README in English (`README.md`) and Spanish (`README.es.md`): about + dedication, features,
  stack, local setup with Supabase CLI, cloud deploy (Supabase + Vercel), environment variables,
  migrations, tests, security notes (open signup, RLS), AI extraction without paid APIs,
  license and fork rules, contributing.
- `.env.example` is not created: the user's tool rules block writing `.env.*` files; env vars
  are documented in the README instead.

## Tasks
- [x] T1 LICENSE (official AGPL-3.0 text), NOTICE.md with section 7 terms, package.json license (route: delegated) — commit 0153caa
- [x] T2 About: license/copies section, original repo link, NEXT_PUBLIC_SOURCE_URL (route: delegated) — commit 871bcd7
- [x] T3 README.md + README.es.md (route: delegated) — commit `docs(readme): rewrite README for self-hosters in English and Spanish`
- [ ] T4 Configurable time zone (`NEXT_PUBLIC_APP_TIME_ZONE`, default America/Argentina/Buenos_Aires, validated) (route: delegated)
- [ ] T5 Invite links built from `NEXT_PUBLIC_SITE_URL` when set; request headers only as fallback (route: delegated)
- [ ] T6 `@types/node` aligned with Node 24 and vitest peer range (route: delegated)
- [ ] T7 Invite-only signup mode: DB setting + Supabase "before user created" auth hook that requires a valid invite token unless signup is open (route: delegated)
- [ ] T8 Donations section (pending user decision on platform)

## Decisions for T4-T7 (2026-12-12)
- Repo stays private; the initial "Duque AI" snapshot stays in history on purpose (user).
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

## Next step
Parent review of T1–T3; T4 stays for later. Links to GitHub work once the repo is public.
