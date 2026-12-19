# Huellita Sanitaria — donations section on the landing, with a CVU
Objective: a donations section on the landing (split, CVU, holder, public list of donors), and the CVU on `/donar`.
Branches: `feat/donate-cvu` from `origin/main` (donations are part of the base edition), merged into `shelters` for the landing. Delivery: ask-on-risk; push and merges into `main` only with the user's OK. Runners: `pnpm test`, `pnpm lint`, `pnpm build`.

## Specs
- S1 "Agreguemos una seccion de donaciones, como dijimos que iba a tener. Debe tener un listado publico de donaciones.": the landing gets a donations section with the public list of donors (the same data as `/donar`: name or "Anónimo", amount, date), plus a link to `/donar`.
- S2 "mencionar que el 70% va a un refugio o animal que necesite recaudar dinero y el 30% al desarrollo y mantenimiento": the section says 70 % goes to a shelter or an animal that needs to raise money and 30 % to development and maintenance. `/donar` says the same.
- S3 "Para donar tiene que ser al CVU [given in chat] (Titular [given in chat])": the section and `/donar` show the CVU and the holder's name, with a button to copy the CVU. (assumption, accepted direction) Both come from environment variables, so the CVU is not written in the public repository and copies of Huellita do not show it: `NEXT_PUBLIC_DONATE_CVU` and `NEXT_PUBLIC_DONATE_HOLDER`. Documented in README.md and README.en.md.
- S4 "tenemos que ver como recopilamos datos" → user's answer: "A mano, como hoy": donations keep being entered by hand by a platform admin in `/admin/donations`; no public form, no payment integration.
- S5 (assumption) Donations are shown when a CVU or the existing `NEXT_PUBLIC_DONATE_URL` is set: `/donar`, the About link and the landing section; with neither, everything stays as today (no section, `/donar` 404).
- S6 (assumption) The landing keeps the v4 look (no effects) and the rules of odd/tasks/landing-page.md; the header gets a "Donaciones" section link, also in the mobile menu.

## Tasks
- [x] T1 (2a53618, merged into shelters in ad820d3) S2-S5 `feat/donate-cvu`: CVU and holder env vars, `/donar` shows them with a copy button, enabled by CVU or URL, About link, split wording, README es/en, tests — delegated writer — Risk: none expected
- [x] T2 S1-S3, S5, S6 `shelters`: merge `feat/donate-cvu`; landing donations section with the list, nav link — delegated writer (continued) — Risk: none expected
- [x] T3 S1-S6 checks (tests, lint, tsc, build, browser at 1280 and 390 px) and push with the user's OK — parent + user

Route evidence: T1 and T2 are delegated by the long-session backstop; T2 depends on T1, so one writer, continued.

## Log
- L1 (2026-12-19, user; CVU and holder redacted here because this file is in a public repository) "Agreguemos una seccion de donaciones, como dijimos que iba a tener. Debe tener un listado publico de donaciones. mencionar que el 70% va a un refugio o animal que necesite recaudar dinero y el 30% al desarrollo y mantenimineto. Ya lo habiammos hablado asi que extrae info de las memorias. Solo cambie el %. Para donar tiene que ser al CVU [redacted] (Titular [redacted]). tenemos que ver como recopilamos datos"
- L2 (2026-12-19) From odd/tasks/huellita-sanitaria-shelters.md: `/donar` (public list, 70/30 split, 404 without `NEXT_PUBLIC_DONATE_URL`) and `/admin/donations` (manual entry by platform admins) already exist on `main` and `shelters` (same code). The donate link must be http(s), so a CVU cannot use it.
- L3 (2026-12-19, user) Data collection: "A mano, como hoy".
- L4 (2026-12-19, user) "si, subilo todo junto cuando esté. No cree las variables aun" (authorizes one push of `shelters` with f313ae2 and this feature once T3 checks pass; the CVU variables are not in Vercel yet, so they must exist before that deploy, or a redeploy follows).
- L5 (2026-12-19) T1 by a delegated writer: helpers resolveDonateCvu, resolveDonateHolder, donationsEnabled; `/donar` CVU block with CopyCvuButton; split wording; About link; README es/en (the admin route is `/administracion/donaciones`). RED: 6 new tests failed first; then vitest 459 (main side), lint, tsc, build. Merge into shelters: README env-table conflict, both rows kept.
- L6 (2026-12-19, user) "listo, ya cargué las variables en Vercel" (NEXT_PUBLIC_DONATE_CVU and NEXT_PUBLIC_DONATE_HOLDER exist before the push).
- L7 (2026-12-19) T2 by the same writer: landing section `#donaciones` between Shelters and Developers (split from `donate.split`, CVU block with CopyCvuButton, donate button only with a URL, latest 5 donors with empty and error states, link to `/donar`); "Donaciones" in the header links and the mobile menu; footer "Donar" follows donationsEnabled. Data: `getLatestDonations` is a "use cache" function (cacheLife stale/revalidate 300 s, expire 1 h) with a cookie-less client (`src/lib/supabase/public.ts`); the build lists `/inicio` as static with 5 m revalidation. Parent: scroll margin for anchored sections (the sticky header covered the titles). T3: vitest 661, lint, tsc, build; with the local stack and 6 temporary test donations (deleted afterwards) the landing showed the latest 5 with names, "Anónimo", ARS and USD amounts and dates, at 1280 and 390 px, no horizontal overflow; the list refreshed by itself within the 5 minutes (a build reuses the previous cached list until then). No real CVU or name in the repository.
- Review assessment of 99da1b2..a2f2543: medium, `under_budget` (645 lines), not auto-reviewed; Risk: none (public data read through the anon role, no guard changed).
