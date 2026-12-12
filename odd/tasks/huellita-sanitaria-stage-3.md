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
- [ ] T1 LICENSE (official AGPL-3.0 text), NOTICE.md with section 7 terms, package.json license (route: delegated)
- [ ] T2 About: license/copies section, original repo link, NEXT_PUBLIC_SOURCE_URL (route: delegated)
- [ ] T3 README.md + README.es.md (route: delegated)
- [ ] T4 Later: configurable time zone, SITE_URL for invite links, @types/node, donations section

## Acceptance criteria
- LICENSE is the unmodified official AGPL-3.0 text; NOTICE.md states the section 7 terms.
- About shows attribution, original repo link and source link; works signed out.
- README covers every item above and matches the real scripts and env vars.
- `pnpm test`, `pnpm lint`, `pnpm build` pass.

## Progress / evidence
- Branch: feat/stage-3-open-source (from feat/ui-header-tuteo at 4fdae0b).

## Next step
T1.
