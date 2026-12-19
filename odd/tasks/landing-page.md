# Huellita Sanitaria — landing page at `/` for visitors without a session
Objective: move the 2026-12-13 landing mock-up into the app, shown at `/` to visitors without a session on the official installation only.
Branch: `shelters` (the deployed edition; the landing describes the shelters features). Delivery: ask-on-risk; push only with the user's OK. Runners: `pnpm test`, `pnpm lint`, `pnpm build`.

## Specs
- S1 "la home lleva directo al login... deberia llevar a la landing que hicimos, cuyo header debe tener las opciones de Crear cuenta e Iniciar sesion": `/` shows the landing to a visitor without a session. Its header has "Crear cuenta" (to `/crear-cuenta`) and "Iniciar sesión" (to `/iniciar-sesion`).
- S2 Accepted proposal: "la landing para quien no inició sesión y el panel para quien sí." A signed-in user at `/` keeps seeing the dashboard, exactly as today.
- S3 Accepted proposal: "en voseo, porque la maqueta estaba en tuteo. Y la sección "Refugios" se actualiza, porque en la maqueta decía "En desarrollo" y ahora la edición de refugios ya existe." The Refugios section describes what the shelters edition really does (see README).
- S4 Accepted proposal: "que solo la vea tu instalación, activada con una variable de entorno, así quien instale su propia copia de Huellita conserva el inicio normal." Variable `NEXT_PUBLIC_SHOW_LANDING`: only the exact value `true` turns the landing on; unset or any other value keeps today's behavior (a visitor without a session at `/` goes to `/iniciar-sesion`). Documented in README.md and README.en.md with the other variables.
- S5 Accepted proposal: "mientras el registro siga en invite_only, "Crear cuenta" va a avisar que hace falta una invitación." No change to the signup flow: "Crear cuenta" links to the existing `/crear-cuenta`.
- S6 Design rules the user gave on the mock-up (saved 2026-12-13, Engram topic huellita/landing-mockup): CTA text "Tengo un refugio" (not "Soy un refugio"); not flat: dots/grid backgrounds, glows, curved/diagonal section cuts, paw ornaments, hover lift, floating cards, reduced motion respected; the brand logo stays as the original, with no ring, border or glow, and no logo in the footer; the 3-steps dashed line runs from the center of circle 1 to the center of circle 3 only (hidden under 900px); no line or sparkline charts (the app has none: show only real features); no spinning rings or orbiting spheres in the hero, instead an animated paw trail (14 alternating paws that appear and fade in order, 7s loop, 0.35s stagger) like an animal walking; the clone command uses https://github.com/krevaestudio/huellita-sanitaria.git and "Ver el código" links to the repository.
- S7 (assumption) Every link goes somewhere that exists: "Guía de instalación" to the README's publishing section on GitHub, "Donar" to `/donar` only when `NEXT_PUBLIC_DONATE_URL` is set (without it `/donar` does not exist), account CTAs to `/crear-cuenta` and `/iniciar-sesion`. The mock-up is the source for sections and layout: https://claude.ai/artifact/7m333iZDY7yWG1xao8UPTn (slug 36bccfe7-e40b-453f-a03a-b118c4a3b151, file `project/Main.dc.html`).
- S8 (assumption) Copy goes through the app's dictionaries (`src/lib/i18n/es.ts` in Argentine voseo, `src/lib/i18n/en.ts` in English), using the app's palette and the existing assets `public/ico.png` and `public/duque.webp`.

## Tasks
- [ ] T1 S1-S8 landing route, session guard for `/`, variable, copy, tests, README es/en — delegated writer — Risk: item 2 (changes the session guard in the proxy)
- [ ] T2 S1-S8 independent verification and browser walk (390 and 1280 px, flag on and off, with and without session) — verifier + parent
- [ ] T3 S4 deploy: `NEXT_PUBLIC_SHOW_LANDING=true` in Vercel (Production) and push with the user's OK — parent + user

Route evidence: T1 is delegated by the long-session backstop (parent context near 150k after the deployment work); it is one unit, so one writer.

## Log
- L1 (2026-12-18, user) "la home lleva directo al login... deberia llevar a la landing que hicimos, cuyo header debe tener las opciones de Crear cuenta e Iniciar sesion"
- L2 (2026-12-18) Checked: the landing was never built; on 2026-12-13 the user chose "Solo maqueta primero". `/` is the dashboard in `src/app/(app)/page.tsx`, and `src/lib/supabase/proxy.ts` sends a visitor without a session to `/iniciar-sesion` because `/` is not in PUBLIC_PATHS.
- L3 (2026-12-18, user) "si, pasala a la app con esa propuesta" (the proposal quoted in S2-S5).
- L4 (2026-12-18) T1 by a delegated writer: rewrite `/` → `/inicio` in the session guard when `shouldShowLanding` holds (flag exactly `true`, no session, pathname exactly `/`); `/inicio` itself stays private, so it is only reachable through the rewrite. RED first (landing.test.ts missing module; proxy.test.ts rewrite test received null); then vitest 648, lint, tsc and build OK. S7 adjusted: "Donar" shows only with `NEXT_PUBLIC_DONATE_URL`, because `/donar` does not exist otherwise.
