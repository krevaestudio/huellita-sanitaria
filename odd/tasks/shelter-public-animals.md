# Huellita Sanitaria — animals for adoption, with photo, on a shelter's public page
Objective: a shelter chooses which of its animals its public page shows, each with one photo and a short text.
Branch: `shelters`. Delivery: ask-on-risk; push only with the user's OK. Runners: `pnpm test`, `pnpm db:test`, `pnpm lint`, `pnpm build`.

## Specs
- S1 "sigamos con los animales en adopción con foto": the public page (`/refugios/<slug>`, or the shelter's subdomain) lists the animals, as in the approved mock-up ("Buscan familia": card with photo, state, name, species/age/weight, text and "Preguntar por <nombre>"; filter by species).
- S2 "Que la opcion de agregar foto la tengan solamente los refugios, me parece lo mejor para optimizar recursos": only an organization's animal can have a photo, never a personal pet. One photo per animal, made small in the browser before the upload, counted in the organization's storage limit.
- S3 (assumption) Nothing appears by itself: the team marks each animal. Any member of the team can do it, like the rest of the animal's record; only admins publish the page itself. Adopted animals never appear.
- S4 (assumption) The page shows name, species, breed, sex, age, weight, state, photo and the public text; never notes, microchip, intake date or health history, and the app says so next to the form.
- S5 (assumption) When an animal is adopted by link, its photo and public text are deleted: it becomes a personal pet (S2).

## Tasks
- [x] T1 (caf7d87) S1-S5 DB: 0026_public_animals.sql (listing table, write functions, public read function, photo bucket, storage limit) + pgTAP 26 — inline — Risk: items 1, 2
- [x] T2 (0d63558) S2-S5 team side: "En la página pública" on the animal's edit page, badge in the list, photo removed on adoption and delete — inline — Risk: item 2
- [x] T3 (d9033af) S1, S4 public side: section "Buscan familia" — inline — Risk: item 2
- [x] T4 (d9033af) README es/en — inline — Risk: none
- [x] T5 Independent verification of T1-T3 — delegated verifier

Route evidence: no writer trigger (each task depends on the previous one), so all writes are inline.

## Log
- L1 (2026-12-17, user) "si, sigamos con los animales en adopción con foto. Que la opcion de agregar foto la tengan solamente los refugios, me parece lo mejor para optimizar recursos"
- Evidence at d9033af: RED first for pgTAP 26 and the helpers; then pgTAP 671, vitest 612, tsc, eslint and build OK. Browser flow walked at 390 and 1280 px: upload (72 KB; a 16 MB noisy image fits in 403 KB), replace, remove, show, filter, "Ver los N animales", WhatsApp, Instagram or no contact, adopted by status and by link, deleted animal, rejected organization, personal pet refused.
- T5: S1-S5 pass, no defects. It also proved the second-factor check on the write functions and the race between an adoption and a listing write (no listing survives).
- Accepted: if deleting an animal fails after its photo file is gone, the page shows a broken image until the delete is retried; a hidden animal's photo stays reachable for whoever kept its address, until the photo is removed.
- Native review of ae0f44f..b962e58 (risk, resilience, reliability): approved and acknowledged. Follow-up in the next commit: the photo cleanup is tried up to 3 times; "Quitar la foto" deletes the file first and says when it cannot; weights keep two decimals (0.04 kg); tests for the adoption cleanup and the photo actions. Left as is: two people uploading a photo of the same animal at the same moment, where one upload may have to be repeated.
- Evidence after the follow-up: vitest 623, pgTAP 671, tsc, eslint and build OK; animals and banner flows walked again in the browser, no errors.
- Pushed to `shelters` on 2026-12-17 with the user's OK. The same day the commit messages were rewritten to drop an attribution line, so the references above use the new identifiers.
