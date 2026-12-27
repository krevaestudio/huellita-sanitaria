# Member names: who is the owner and who is a caregiver

Objective: the list of people of a pet shows every person by name with their role as a badge, so a caregiver can tell who the owner is.
Branches: `shelters` first, then the same change on `feat/member-names` (from `main`), because both editions are deployed. Delivery: ask-on-risk; push, merge and the production migration are the user's decisions. Test runners: vitest (`pnpm test`), pgTAP (`supabase test db`).

## Specs

- S1 "Tu nombre" in Mi cuenta, "que se puede cambiar cuando quieras".
- S2 "Pedirlo al crear una invitación y al aceptarla, si todavía no lo cargaste."
- S3 The list is titled "Personas con acceso", with the role always as a badge and never alone on a line: "Andrés · `Dueño`", "Pruebita (Vos) · `Cuidador`".
- S4 "El cuidador ve el nombre del dueño, pero no su correo. El dueño ve el nombre y también el correo de cada cuidador."
- S5 Without a name yet: "Todavía no cargó su nombre · `Dueño`".
- S6 Both editions get it ("eso va a tener que deslplegarse en ambos"): the same migration file on both branches. Applying it before the new code must not break the deployed code (assumption: migration first, then code).

## Tasks

- [x] T1 S1, S4, S6 migration 0029 with pgTAP tests and types (inline). Risk: item 2 (who sees which email) and item 3 (return type of `list_pet_members`) — 32193fe
- [x] T2 S1-S5 app: account form, invite and accept forms, list, README (inline) — 6b8f730
- [x] T3 S6 port to `feat/member-names` from `main` (inline) — ec8adac, 505086b
- [x] T4 independent verification of S1-S6 (PASS), native review of `shelters` (approved)

## Log

- L1 (2026-12-26) User: "Y en la parte de editar mascota parece que yo soy el dueño, mira: [Image #1] suér confuso como esta delimitado dueño/cuidador"
- L2 (2026-12-26) User: "Pero dice "Dueño" y una linea fina donde abajo esta el email del cuidador, enronces parece que es la lista de dueños... Eso digo. El dueño tiene que ser visible igual, aunque sea con nombre y no email"
- L3 (2026-12-26) User, approving the proposal quoted in S1-S5: "si, implementalo asi. pero ojo que esa parte tambien esta en la version sin shelters. eso va a tener que deslplegarse en ambos"
- L4 Cause: a caregiver gets no label for the owner (privacy, 0013), so `memberDisplay` used the role as the name. `pet_members.display_name` exists but no screen ever sets it. The name belongs to the account, not to each pet, so it gets its own table.
- L5 Out of scope: adoption links (the adopter becomes the only owner) and the activity log (keeps the email, only the owner reads it).
- L6 (2026-12-26) T1, T2: RED seen first (pgTAP: functions missing; vitest: 11 failing). GREEN: pgTAP 693, vitest 683, tsc, lint, build. Checked in the browser against the local stack: caregiver without names, invite asking for the owner's name, accept asking for the caregiver's, final list "Andrés · Dueño", "Pruebita (Vos) · Cuidador", name changed in Mi cuenta. Test data deleted.
- L7 (2026-12-26) T3: same migration file; the app change re-applied over main's older layout. vitest 475, tsc, lint, build OK.
- L8 (2026-12-26) T4 independent verification: S1-S6 PASS, no blockers; all of main's migrations plus 0029 applied on a temporary database (tests 13 and 29 pass). Fixed from its notes: names without visible characters are rejected; unused imports removed on `feat/member-names`. After the fix: vitest 684 and 476, tsc and lint OK.
- L9 (2026-12-26) Native review of 1277d71..eaecbff (user granted consent; lenses risk and reliability; assessed medium): approved and acknowledged. Advisory follow-ups, not fixed: `set_my_name` does not reject invisible names on a direct call (the app does); a failed `get_my_name` read inside an action says "Escribí tu nombre." instead of a general error; Mi cuenta refills the name without collapsing inner spaces until a reload.
- Next: the user decides on pushing, merging `feat/member-names` into `main`, and applying 0029 in production (before the code).
