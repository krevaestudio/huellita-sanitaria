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
- [ ] T1 S1-S5 DB: 0026_public_animals.sql (listing table, write functions, public read function, photo bucket, storage limit) + pgTAP 26 — inline — Risk: items 1, 2
- [ ] T2 S2-S5 team side: "En la página pública" on the animal's edit page, badge in the list, photo removed on adoption and delete — inline — Risk: item 2
- [ ] T3 S1, S4 public side: section "Buscan familia" — inline — Risk: item 2
- [ ] T4 README es/en — inline — Risk: none
- [ ] T5 Independent verification of T1-T3 — delegated verifier

Route evidence: no writer trigger (each task depends on the previous one), so all writes are inline.

## Log
- L1 (2026-12-17, user) "si, sigamos con los animales en adopción con foto. Que la opcion de agregar foto la tengan solamente los refugios, me parece lo mejor para optimizar recursos"
