# Huellita Sanitaria — clearer header and informal Spanish

## Objective
Make the app header easy to understand and switch all Spanish UI copy from formal
("usted", "le", "su") to informal "tú" (neutral tuteo).

## Problem / why
User testing on the local stack (2026-12-12): the header is confusing. Today it wraps
logo, pet switcher (select + "Cambiar" button + "+ Agregar mascota"), "Cerrar sesión" and
nav links in one flex-wrap row, so controls land in unpredictable places, the switcher needs
a separate submit button, and account actions sit between pet actions and navigation.
The user also asked for informal Spanish everywhere.

## Decisions
- Header: one compact row. Left: icon + app name (home). Right: a pet menu showing the
  current pet (initial avatar + name + chevron). The menu lists the user's pets (tap to
  switch, current marked), "Agregar mascota", "Editar mascota y cuidadores", and, separated,
  "Cerrar sesión". Works without JavaScript (`<details>`/form buttons), keyboard and screen
  reader accessible, 44px targets. Section navigation stays below the header on desktop and
  in the bottom tab bar on mobile.
- Tuteo is neutral Spanish ("tú": "inicia sesión", "tus mascotas", "puedes"), not voseo.
  Only the Spanish dictionary and any Spanish strings outside it change; English unchanged.
  The lab extraction prompt (sent to external AI) may stay as is unless it addresses the user.
- Keep current colors, typography and the poodle icon.

## Tasks
- [x] T1 Tuteo sweep in Spanish copy (route: delegated, writer: many strings across files) — commit db6feb3
- [x] T2 Header redesign with pet menu (route: delegated, writer: 2+ non-trivial files) — commit 9972b7b

- [x] T3 Species icon avatar instead of the name initial in the pet menu (route: delegated) — commit 50a3929
- [x] T4 Show who is signed in (email) in the account menu (route: delegated) — commit fa8e65b

- [x] T5 About page: origin, what it is, why it is open source, closing dedication to Duque (route: delegated)

## Added decisions (user request 2026-12-12)
- Pet avatars use a species icon (lucide-react, ISC license): dog=Dog, cat=Cat, bird=Bird,
  rabbit=Rabbit, rodent=Rat, reptile=Turtle, ferret and other=PawPrint. Decorative icon plus
  accessible text (pet name / species label).
- The menu shows the signed-in account (email) above "Cerrar sesión", also in the onboarding
  (account-only) state.

## Acceptance criteria
- No "usted"/formal imperative left in Spanish UI copy (grep check recorded).
- Header fits one row on a 360px-wide phone; switching pet is one tap from the open menu.
- Sign out is inside the menu, not next to pet actions.
- `pnpm test`, `pnpm lint`, `pnpm build` pass; visual check on desktop and mobile widths.

## Progress / evidence
- Branch: feat/ui-header-tuteo (from feat/stage-2-multi-pet at db0660e).

- T1 evidence: all changes in `src/lib/i18n/es.ts` (no Spanish UI strings exist outside the
  dictionary; `src/lib/extraction/prompt.ts` addresses the external assistant, not the user, so it
  stays formal). No test asserted the formal copy.
  Check grep (formal imperatives/pronouns addressing the user):
  `grep -nE "\b([Uu]sted|[Ii]ngrese|[Ss]eleccione|[Rr]evise|[Ii]ntente|[Pp]uede|[Ee]lija|[Pp]ruebe|[Pp]ida|[Cc]opie|[Pp]egue|[Cc]ree|[Cc]omplete|[Aa]gregue|[Uu]se|[Cc]omparta|[Vv]erifique|[Ss]uba|[Dd]ivida|[Aa]cepte|[Ii]nicie|[Rr]epita|[Le]e|[Ss]us?|[Ss]u|[Tt]iene)\b" src/lib/i18n/es.ts`
  → only third-person matches remain (the pet's "su historia clínica", the document's "su archivo",
  "no se puede deshacer", "Tu cuenta todavía no tiene…"); zero second-person formal forms.
  `pnpm test`: 29 files / 239 tests passed; `pnpm lint`: exit 0; `pnpm build`: succeeded.

- T2 evidence: `src/app/(app)/pet-menu.tsx` (server; `<details>` menu with pet forms calling
  `selectPet`, add/edit links, sign out; account-only trigger when there is no current pet,
  `getPetChoices` never redirects), `src/app/(app)/menu-disclosure.tsx` (client: closes on outside
  pointerdown, Escape (refocuses the trigger), focus leaving, link click and form submit, since the
  layout persists and Cache Components keeps `<details>` state), `src/app/(app)/layout.tsx` (one
  non-wrapping row; nav on its own row from `md`, bottom tab bar below), old `pet-switcher.tsx`
  removed, `pets.switcher` keys replaced by `pets.menu` in en/es. Test-first: `src/lib/pets/initial.test.ts`
  RED (module missing) then GREEN (5 tests) for `petInitial` (grapheme-safe, "?" when blank).
  `pnpm test`: 30 files / 244 tests passed; `pnpm lint`: exit 0; `pnpm build`: succeeded.
  Visual check: headless Firefox screenshots of a static harness using the compiled production CSS
  and the component markup (app pages need a login, not available to the writer) at 360px and
  1280px: one row at 360px (long pet names and the app name truncate), the open panel fits the
  screen above the mobile tab bar; at 1280px nav is its own row under the header bar.

- T3 evidence: `lucide-react` 1.90.0 added; Dog, Cat, Bird, Rabbit, Rat, Turtle and PawPrint all
  exist in it. Pure mapping `speciesIconName` in `src/lib/pets/avatar.ts` (unknown/missing → paw),
  `src/app/(app)/pet-avatar.tsx` renders it (round accent avatar, icon `aria-hidden`; the pet name stays
  the accessible text). `getPetChoices` already returned `species` (`PET_COLUMNS`), no select change.
  `petInitial` and its test removed (no other users). Test-first: `src/lib/pets/avatar.test.ts` RED
  (module missing) then GREEN (9 tests). `pnpm test`: 30 files / 248 passed; `pnpm lint`: exit 0;
  `pnpm build`: succeeded.
- T4 evidence: `src/lib/pet.ts` adds a per-request memoized `loadClaims` (one `getClaims()` shared by
  `getCurrentPet` and `getPetChoices`); `getPetChoices` returns `email` from the claims (`null` when
  missing), still never redirects. The menu shows "Sesión iniciada como" / "Signed in as" + email
  (truncated, full value in `title`) above "Cerrar sesión", in both the pet and account-only states;
  hidden when no email. New key `pets.menu.signedInAs` in en/es. No meaningful runnable RED (server
  component wiring, no component test setup); checked with build and visual harness.
  `pnpm test`: 30 files / 248 passed; `pnpm lint`: exit 0; `pnpm build`: succeeded.
  Visual check: headless Firefox, static harness with the compiled production CSS and the menu markup,
  360px: species icons legible in the round avatars, long email truncates inside the panel.

- T5 evidence (commit da7c65d): public `/about` (`src/app/about/page.tsx`, outside `(app)`, login-page
  tokens, `/ico.png`, `max-w-[40rem]`, `leading-relaxed`, "Volver" link to `/`, dedication centered,
  italic, with a PawPrint icon under a divider); `/about` added to `PUBLIC_PATHS` in
  `src/lib/supabase/proxy.ts` (signed-in users are not redirected away; only /login and /signup are);
  copy under `about` in en/es (sections array + title/link/back/dedication) plus `pets.menu.about`;
  "Acerca de" link under the login and signup cards; "Acerca de Huellita Sanitaria" item (lucide `Info`)
  above the account section in both menu states. Metadata title from `about.title`
  (`<title>Acerca de Huellita Sanitaria</title>` observed). No meaningful RED (static copy).
  `curl http://localhost:3100/about` signed out: 200; HTML contains the dedication text; /login HTML
  links to /about. `pnpm test`: 30 files / 248 passed; `pnpm lint`: exit 0; `pnpm build`: succeeded
  (`/about` static). Visual check: headless Firefox against the dev server at 360px.

## Next step
Manual check in the real app (signed in): switch pet from the menu, open/close behavior after navigation.
- Parent check: `pnpm test` 244 passed; screenshot of the open menu at 360px reviewed.
  Review assessment db0660e..HEAD (untracked `AGENTS.md` excluded): medium, 662 lines,
  `review_due` false (`under_budget`).

## About page decision (T5)
- Public route `/about` (no login), linked from the login page and from the pet menu.
- Copy drafted by the parent in es (tú) and en; the user may edit it. It avoids private details
  (no names of the caregivers, no medical data).
- About copy revised by the user (parent, inline): "Por qué es libre" closing and dedication
  updated in es/en. `pnpm test` 248 passed; `pnpm lint` clean; `/about` serves the new text.
- Backlog (user, later): donations section.
- About photo (parent, inline, user request): `public/duque.webp` from the user's photo, resized to
  800px and metadata stripped (only an ICC profile was present; no EXIF/GPS); shown above the
  dedication with es/en alt text. `pnpm test` 248 passed; lint clean; build passed; 360px screenshot ok.
