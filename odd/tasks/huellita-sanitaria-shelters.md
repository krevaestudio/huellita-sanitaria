# Huellita Sanitaria — shelters edition and donations
Objective: offer two editions, `main` for individuals and `shelters` for shelters and rescuers (a superset that still lets individuals sign up), plus a donations page with a public, manually entered ledger.
Branches: `feat/editions` (from main f454f73, main-side work), `shelters` (from main, shelter work; main is merged into it, never the reverse). Delivery: ask-on-risk. Runners: `pnpm test` (vitest), `pnpm db:test` (pgTAP), `pnpm lint`, `pnpm build`.

## Specs
- S1 Two editions, two branches: "Me gustaria mantenerlo en dos ramas, entonces que cada persona que quiera forkear/copiar/reutilizar/etc nuestro repo, pueda elegir entre hacerlo con la version para individuos o la version para refugios y rescatistas." The READMEs (es/en) explain both editions and which branch to clone.
- S2 The shelters edition is a superset: "La version para refugios y rescatistas NO implica que no se puedan registrar usuarios solitarios, sino que agrega funciones. eso quiero que quede claro. Porque yo voy a levantar la "version original" y se va a tener que poder hacer multitennant para refugios/rescates y tambien se va apoder registrar Juancito que tiene un caniche y lo cuida con su novia."
- S3 Donations go to the project, with a donations page and a public ledger: "las donaciones van a ser al proyecto. Necesitamos una pagina de donaciones. Y pense en lo siguiente: llevar un registro publico de donaciones."
- S4 The split: "Y se va a repartir asi: 70% para un refugio o rescatista que lo necesite, o un animalito que necesite cirugia / 30% mantenimiento del proyecto (servidores, dominio, mantenimiento, mejoras, seguridad)"
- S5 Donations are entered by hand: "manual" (answer to: registered automatically by a payment provider, or entered by hand from a panel).
- S6 (assumption, proposed in chat, not objected) Ledger shows incomes and outflows (where the 70% went: beneficiary, amount, date, optional receipt link). Donors show as "Anónimo" unless they consented to show their name. Only platform admins write the ledger; anyone can read it.
- S7 (assumption, proposed in chat, not objected) Donations page lives in `shelters`; `main` only gets an optional donate link configured by environment variable, so forks can point it at their own account or leave it out.
- S8 (assumption, proposed earlier, not objected) Shelter features: organizations with roles (admin, vet, volunteer); a pet belongs to a person or to an organization; multi-animal list with search, statuses (available, in foster care, adopted), intake date and microchip; adoption moves the animal to the adopter's account with its full history; platform admins approve each new shelter; per-organization storage limit.

## Tasks
- [x] T1 S1, S7 `feat/editions`: optional donate link (`NEXT_PUBLIC_DONATE_URL`) on About; About copy no longer says "sin pagos"; README es/en editions section + env var — inline — RED then GREEN — 1adeef5 (on main, pushed)
- [x] T2 S6 `shelters`: platform admins (table, `is_platform_admin()` helper, pgTAP) — inline — Risk: item 2 — RED then GREEN — 29e5408
- [ ] T3 S3-S6 `shelters`: donation ledger table (public read, admin write) + pgTAP; public /donate page with 70/30 split and ledger; admin panel to add/edit/delete entries; i18n es/en — inline — Risk: item 2
- [ ] T4 S2, S8 `shelters`: organizations, members and roles, pets.org_id, access = pet member or org member; approval state; pgTAP — inline — Risk: items 1, 2
- [ ] T5 S8 `shelters`: create shelter, members/invites UI, admin approval page, storage limit — inline
- [ ] T6 S8 `shelters`: animals list with search, statuses, intake date, microchip — inline
- [ ] T7 S8 `shelters`: adoption transfer to adopter account — inline — Risk: item 2
- [ ] T8 S1, S2 `shelters`: README es/en for the shelters edition — inline
- [ ] T9 Independent verification of T2-T4, T7 (Risk item 2) — delegated verifier

Route evidence: no writer trigger (units depend on each other: T3-T7 build on T2/T4), so all writes are inline.

## Log
- L1 (2026-12-13, user) "bueno, agreguemos la serie de funcionalidades para refugios y rescatistas, y las donaciones. Me gustaria mantenerlo en dos ramas, entonces que cada persona que quiera forkear/copiar/reutilizar/etc nuestro repo, pueda elegir entre hacerlo con la version para individuos o la version para refugios y rescatistas. La version para refugios y rescatistas NO implica que no se puedan registrar usuarios solitarios, sino que agrega funciones. eso quiero que quede claro. Porque yo voy a levantar la "version original" y se va a tener que poder hacer multitennant para refugios/rescates y tambien se va apoder registrar Juancito que tiene un caniche y lo cuida con su novia."
- L2 (2026-12-13, user) "las donaciones van a ser al proyecto. Necesitamos una pagina de donaciones. Y pense en lo siguiente: llevar un registro publico de donaciones. Y se va a repartir asi: 70% para un refugio o rescatista que lo necesite, o un animalito que necesite cirugia / 30% mantenimiento del proyecto (servidores, dominio, mantenimiento, mejoras, seguridad)"
- L3 (2026-12-13, user) "manual"
- L4 Repo map: no platform-admin concept exists; access is pet-scoped via is_pet_member/is_pet_owner (0012:46-70); app_settings (0007) is the only instance config; About copy (es.ts:24) says "sin pagos, sin recopilación de datos".
- L5 Next: T1.
- L6 T1 done (RED: 3 resolveDonateUrl tests failed; GREEN: 425 pass, lint, build with the donate link rendered). Native review assessed high (review_due); consent prompt answered with a different request, so T1 was not reviewed natively.
- L7 (2026-12-13, user) "esta vez, quiero que gentle-ai no solamente analice este cambio, sino que analice todo el proyecto, todo el avance" -> native review only covers a diff; ran judgment-day on the whole repo at ef05d69 instead (user: "si, corre judgment-day sobre todo el proyecto"). Verdict APPROVED, no CRITICAL; 4 WARNINGs confirmed by both judges.
- L8 (2026-12-13, user) "si, arregla los 4 y después guarda en engram" -> fixed on fix/judgment-day-findings: 8cb23e4 (0013 list_pet_members, owner sees member emails), a218b7f (deletePet order + paginated listing), d018d01 (README corrections). pnpm test 425, pgTAP 273 pass. Scoped re-judgment APPROVED (one single-judge WARNING kept as info: partial deletePet failure loses documents but is retryable). Side effect: supabase db reset wiped the local test accounts in usuarios.txt.
- L9 (2026-12-14, user) "hace merge y push de todo lo que hicimos. Y guarda los avances en engram" -> fast-forwarded main to the fixes, rebased feat/editions on it (T1 is now 1adeef5), fast-forwarded main, checks green (428 vitest, 273 pgTAP, tsc, lint), pushed main f454f73..1adeef5.
- L10 Next: T2 on a new branch `shelters` from main.
- L11 (2026-12-16, user) "sigamos con esto, no recuerdo donde quedamos" -> branch `shelters` from main 29cdddb.
- L12 T2 done: 0014_platform_admins.sql (granted by SQL only, no client grants, is_platform_admin() requires MFA like pet data). RED: 14_platform_admins planned 9 ran 0; GREEN: pgTAP 282, vitest 428, tsc, lint. db reset wiped local accounts again. Native review assessed high (item 2), consent asked.
