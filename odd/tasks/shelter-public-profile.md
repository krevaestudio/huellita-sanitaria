# Huellita Sanitaria — public profile of a shelter or rescuer
Objective: each approved organization gets a public page with its banner, contact data and donation link (the "individual donation link"), edited by its admins.
Branch: `shelters` (the voseo change goes to `main` first and is merged). Delivery: ask-on-risk; push only with the user's OK. Runners: `pnpm test`, `pnpm db:test`, `pnpm lint`, `pnpm build`.

## Specs
- S1 Individual donation link: "En enlace de donacion individual creemoslo." A donor without an account sees the organization's donation link (a URL or a bank alias, `organizations.donation_link`) on its public page and on a short page to share (`/refugios/<slug>/donar`).
- S2 Approved design, with changes: "Me encanta!" (mock-up https://claude.ai/artifact/RhgQMmwJf6dbqQRBgTnPNc). Address `/refugios/<slug>`, as proposed; `elrefugio.huellitasanitaria.com` is the user's example and stays for later (needs a wildcard domain).
- S3 "El banner prinicpal lo deberian subir desde cada perfil los refugios, al igual que los datos de contacto." Admins of the organization upload the banner and edit the contact data themselves.
- S4 "Dejemos: Whatsapp, instagram, direccion, y la donacion. Quitemos los horarios de visita x ahora."
- S5 "El banner por defecto hay que hacer uno, ese esta bien pero no es del estilo." A default banner in the style of the logo (white outline on navy) shows until the organization uploads its own.
- S6 "recuerda la paleta de colores que usamos": only the tokens of `src/app/globals.css`.
- S7 "Acordate de usar el voseo, es en argentina todo": every Spanish text uses voseo (app, emails, README).
- S8 (assumption, proposed and not objected) Nothing is public until an admin turns the page on, and only approved organizations have one. Public animals with photos are a second stage; clinical data and `pets.notes` stay private.

## Tasks
- [x] T1 S7 `main`: voseo in es.ts, README.md and the email templates — inline — Risk: none — 23312c1 (main), f93a1eb (merge)
- [x] T2 S2-S6 mock-up updated with the changes and the default banner — inline — same artifact, checked at 390 and 1280 px
- [ ] T3 S1, S3, S4, S8 DB: 0025_organization_profiles.sql (profile table, admin-only write functions, public read function, public banner bucket) + pgTAP 25 — inline — Risk: items 1, 2
- [ ] T4 S1, S3, S4, S8 admin page `/organizaciones/[id]/perfil` (banner, data, donation, on/off) — inline — Risk: item 2
- [ ] T5 S1, S2, S5, S6 public pages `/refugios/[slug]` and `/refugios/[slug]/donar` with link previews — inline — Risk: item 2
- [ ] T6 README es/en of the shelters edition — inline — Risk: none
- [ ] T7 Independent verification of T3-T5 (Risk item 2) — delegated verifier

Route evidence: no writer trigger (T4 and T5 depend on T3 and share the profile helpers), so all writes are inline.

## Log
- L1 (2026-12-17, user) "En enlace de donacion individual creemoslo. Antes, haceme un artifact de lo que podria ser el perfil de un reufgio o rescatista, por ejemplo elrefugio.huellitasanitaria.com"
- L2 Proposed: profile with description, contact and donation first, animals with photos later; address `/refugios/<slug>`; nothing public until an admin turns it on.
- L3 (2026-12-17, user) "Me encanta! Acordate de usar el voseo, es en argentina todo. Me gusta. El banner prinicpal lo deberian subir desde cada perfil los refugios, al igual que los datos de contacto. Dejemos: Whatsapp, instagram, direccion, y la donacion. Quitemos los horarios de visita x ahora. El banner por defecto hay que hacer uno, ese esta bien pero no es del estilo. Y recuerda la paleta de colores que usamos"
- L4 T1 done: 522 unit tests pass on shelters, 453 on main (RED: the test that pins "(tú)" failed until it asked for "(vos)").
