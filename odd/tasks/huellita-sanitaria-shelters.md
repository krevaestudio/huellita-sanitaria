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
- [ ] T1 S1, S7 `feat/editions`: optional donate link (`NEXT_PUBLIC_DONATE_URL`) on About; About copy no longer says "sin pagos"; README es/en editions section + env var — inline
- [ ] T2 S6 `shelters`: platform admins (table, `is_platform_admin()` helper, pgTAP) — inline — Risk: item 2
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
