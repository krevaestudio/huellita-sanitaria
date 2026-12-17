# Huellita Sanitaria — public profile of a shelter or rescuer
Objective: each approved organization gets a public page with its banner, contact data and donation link (the "individual donation link"), edited by its admins.
Branch: `shelters` (the voseo change goes to `main` first and is merged). Delivery: ask-on-risk; push only with the user's OK. Runners: `pnpm test`, `pnpm db:test`, `pnpm lint`, `pnpm build`.

## Specs
- S1 Individual donation link: "En enlace de donacion individual creemoslo." A donor without an account sees the organization's donation link (a URL or a bank alias, `organizations.donation_link`) on its public page and on a short page to share (`/refugios/<slug>/donar`).
- S2 Approved design, with changes: "Me encanta!" (mock-up https://claude.ai/artifact/RhgQMmwJf6dbqQRBgTnPNc). Address `/refugios/<slug>`, as proposed; `elrefugio.huellitasanitaria.com`, the user's example, is S9.
- S3 "El banner prinicpal lo deberian subir desde cada perfil los refugios, al igual que los datos de contacto." Admins of the organization upload the banner and edit the contact data themselves.
- S4 "Dejemos: Whatsapp, instagram, direccion, y la donacion. Quitemos los horarios de visita x ahora."
- S5 "El banner por defecto hay que hacer uno, ese esta bien pero no es del estilo." A default banner in the style of the logo (white outline on navy) shows until the organization uploads its own.
- S6 "recuerda la paleta de colores que usamos": only the tokens of `src/app/globals.css`.
- S7 "Acordate de usar el voseo, es en argentina todo": every Spanish text uses voseo (app, emails, README).
- S8 (assumption, proposed and not objected) Nothing is public until an admin turns the page on, and only approved organizations have one. Public animals with photos are a second stage; clinical data and `pets.notes` stay private.
- S9 Subdomains: "funcionaria tambine asi? elrefugio.huellitasanitaria.com/donar ?" / "si, programalos". With `NEXT_PUBLIC_SHELTERS_DOMAIN` set, `<slug>.<domain>` shows the page and `<slug>.<domain>/donar` the donation page; every shared link uses them. Without it nothing changes: "aun no tengo el dominio prinical". `/refugios/<slug>` keeps working.

## Tasks
- [x] T1 S7 `main`: voseo in es.ts, README.md and the email templates — inline — Risk: none — 23312c1 (main), f93a1eb (merge)
- [x] T2 S2-S6 mock-up updated with the changes and the default banner — inline — same artifact, checked at 390 and 1280 px
- [x] T3 S1, S3, S4, S8 DB: 0025_organization_profiles.sql (profile table, admin-only write functions, public read function, public banner bucket) + pgTAP 25 — inline — Risk: items 1, 2 — 80cf872 — RED: 25_organization_profiles failed without the migration; GREEN: 58 pass
- [x] T4 S1, S3, S4, S8 admin page `/organizaciones/[id]/perfil` (banner, data, donation, on/off) — inline — Risk: item 2 — 0803631 — profile.test.ts and errors.test.ts; driven in Firefox
- [x] T5 S1, S2, S5, S6 public pages `/refugios/[slug]` and `/refugios/[slug]/donar` with link previews — inline — Risk: item 2 — e246206 — driven in Firefox signed out at 390 and 1280 px, no overflow, no browser errors
- [x] T6 README es/en of the shelters edition — inline — Risk: none — dabd71a
- [x] T7 Independent verification of T3-T5 (Risk item 2) — delegated verifier — no defect found
- [x] T8 S9 subdomains (`public-address.ts`, proxy, links, canonical address, README es/en) — inline — Risk: item 2 (the proxy decides which requests skip the session check)

Route evidence: no writer trigger (T4 and T5 depend on T3 and share the profile helpers), so all writes are inline.

## Log
- L1 (2026-12-17, user) "En enlace de donacion individual creemoslo. Antes, haceme un artifact de lo que podria ser el perfil de un reufgio o rescatista, por ejemplo elrefugio.huellitasanitaria.com"
- L2 Proposed: profile with description, contact and donation first, animals with photos later; address `/refugios/<slug>`; nothing public until an admin turns it on.
- L3 (2026-12-17, user) "Me encanta! Acordate de usar el voseo, es en argentina todo. Me gusta. El banner prinicpal lo deberian subir desde cada perfil los refugios, al igual que los datos de contacto. Dejemos: Whatsapp, instagram, direccion, y la donacion. Quitemos los horarios de visita x ahora. El banner por defecto hay que hacer uno, ese esta bien pero no es del estilo. Y recuerda la paleta de colores que usamos"
- L4 T1 done: 522 unit tests pass on shelters, 453 on main (RED: the test that pins "(tú)" failed until it asked for "(vos)").
- L5 T3-T6 done. Checks on shelters: 562 unit tests, 611 pgTAP tests, eslint, tsc and build pass. Browser flow with a temporary shelter (removed afterwards): save with invalid and reserved values, publish, public page, donation page, banner upload (PNG and WEBP become a 1500x500 JPEG), replace, remove, unpublish.
- L6 Choices made while building: the banner goes from the browser straight to a public bucket, redrawn first so the photo loses its hidden data (place, device); the donation form moved from the organization page to the public page settings; reserved addresses answer like taken ones; a rejected organization's page stops showing; banners keep a 3:1 shape on every screen so the default drawing is never cut.
- L7 T7 done: the verifier ran the tests again and probed the database (second factor, other organizations, pending ones, banners of others, null values, anonymous reads); no defect. Noted, not changed: a banner stays reachable by its random address after unpublishing, two uploads at once can pass the 5-file limit by one, and "already in use" reveals that an address is taken. S6 checked by the parent: no hard-coded colours in the new screens (only the white behind transparent images). Banner checked at 390, 1280 and 1920 px.
- L8 (2026-12-17) Native review of f93a1eb..76cfd3a, approved by the user ("Revisar este cambio"): approved, no blocking finding, acknowledged. Its warnings were real and are fixed in the next commit: the donation form and "Dejar de publicar" also work while the organization is not approved (the form had been lost for pending ones); the team sees that a rejected organization's page is hidden; interrupted banner uploads are cleaned up before the next one instead of filling the 5 files; an unclear save error no longer deletes a banner that may be in use; a loading failure does not tag the page as missing; line breaks count as one character. RED first for the last one and for the list of unused files; pgTAP now covers reading and deleting banners. After the fix: 564 unit tests, 617 pgTAP, eslint, tsc, build and the browser flow pass.
- L9 (2026-12-17, user) "funcionaria tambine asi? elrefugio.huellitasanitaria.com/donar ?"
- L10 (2026-12-17, user) "si, programalos y subi todo a GitHub. Mi idea es basar todo lo relacionado a refugios con los multitennant, pero claro, aun no tengo el dominio prinical"
- L11 T8: only the two public pages live on a subdomain; any other path shows "Esta página no existe", so nobody signs in on a shelter's address. A redirect to the app was tried first and dropped: `next start` turns a redirect to its own origin into a relative one, which loops on localhost. RED: public-address.test.ts failed without the module. Checks: 594 unit tests; Firefox on `refugio-temporal.localhost` with the build and with `next dev`; the whole earlier flow again without the variable. Also fixed on `main`: the last "tú" sentences of README.md (c6b1318).
- L12 Independent verification of T8 (Risk item 2): no defect; S9 met. No host or path reaches a private page from a subdomain, and without the variable the proxy works as before. `/donar/` is redirected to `/donar` by Next before the proxy.
