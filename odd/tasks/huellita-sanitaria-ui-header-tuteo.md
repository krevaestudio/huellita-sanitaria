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

- [ ] T3 Species icon avatar instead of the name initial in the pet menu (route: delegated)
- [ ] T4 Show who is signed in (email) in the account menu (route: delegated)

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

## Next step
Manual check in the real app (signed in): switch pet from the menu, open/close behavior after navigation.
- Parent check: `pnpm test` 244 passed; screenshot of the open menu at 360px reviewed.
  Review assessment db0660e..HEAD (untracked `AGENTS.md` excluded): medium, 662 lines,
  `review_due` false (`under_budget`).
