# Huellita Sanitaria — security hardening audit

## Objective
Deep security review of the whole app before publishing: vulnerabilities, weak spots, gaps,
backdoors, insecure defaults, and known exploited vulnerabilities in the frameworks and
dependencies we use. Fix what is found.

## Constraints
- User budget: leave at least 5% of the session's tokens free (advisory; the parent keeps
  delegations bounded and its own context thin; no runtime telemetry is available).
- Local Supabase has user test data: no `db:reset`; new migrations via `npx supabase migration up`.
- No `.env*` reads or writes. No push without the user. Repo private until 2026-12-17, when the user asked to make it public.

## Tasks
- [x] T1 Code and configuration audit (read-only, delegated explorer): auth, RLS, storage, server actions, proxy, headers, uploads, XSS, CSRF, SSRF, open redirects, secrets, logging, dependency hygiene, Supabase config
- [x] T2 Known vulnerabilities research (read-only, delegated researcher): CVEs/advisories, especially actively exploited, for Next.js, React/RSC, Supabase libs/CLI/auth, other deps
- [x] T3a Dependencies, headers, auth config, info leaks (delegated writer)
- [x] T3b Owner role, access revocation, cross-pet integrity, invite/signup hardening, upload checks (delegated writer)
- [ ] T4 Independent verification of the fixes

## Findings (T1 + T2, 2026-12-12)
- Deps: production tree not affected by published advisories; 5 `pnpm audit` findings are dev-only
  (cross-spawn via eslint, Windows-only; minimatch via typescript-estree). Node v24.12.0 runtime is
  affected by 2026 Node security releases (fixed in 24.24.0). Next.js announced a security release
  for 2026-12-15 on the 16.5.x line only. React2Shell (CVE-2025-55182, CISA KEV) does not affect 19.3.0;
  CVE-2026-126187 already fixed in Next's bundled React (16.4.1+).
- Code/config confirmed: no security headers and `X-Powered-By`; weak auth defaults (min password 6,
  `secure_password_change` off, confirmations off, MFA off); signup open by default; FKs bypass RLS so
  records can reference another pet's documents; `documents.storage_path`/`mime_type` client-controlled;
  no member removal or invite revocation; signup account enumeration; MIME checked only by declared
  type and PDF iframe unsandboxed; filenames in logs. Suspected: shared per-IP auth rate limit (server-side
  auth calls); invite token reusable by editing user metadata; header fallback for invite host.

## Decisions (user, 2026-12-12)
- Access model: owner + caregivers. The pet creator is the owner; only the owner removes caregivers,
  revokes and creates invites, transfers ownership and deletes the pet. Caregivers create and edit
  records and can leave. Existing pets: the earliest member becomes owner.

## Progress / evidence
- Branch: fix/security-hardening (from main at 3c90dd9).

### T3a (delegated writer, 2026-12-12)
- 8e89645 fix(deps): next/eslint-config-next 16.5.1, react/react-dom 19.3.1, transitive
  @typescript-eslint bumped so minimatch is 11.0.12 and cross-spawn 7.1.2; `.nvmrc` 24.24.0 and
  `engines.node >=24.24.0`. No 16.5 breaking change applies (only `experimental.lockDistDir` removal,
  unused). Evidence: pnpm audit "No known vulnerabilities found"; test 271/271; lint ok; build ok.
- 0188b14 feat(security): `src/lib/security/headers.ts` (pure, 11 tests, RED first) + `next.config.ts`
  (`poweredByHeader: false`, headers on `/:path*`). CSP uses `'self' 'unsafe-inline'` (no nonce: nonces
  force dynamic rendering and break PPR static shells), `'unsafe-eval'` only in development,
  `upgrade-insecure-requests` only in production with an https Supabase URL; HSTS production only;
  camera blocked (upload form has no `capture`). Evidence: curl -I /login and /about on dev (3100) and
  a `next start` build (3101) show the headers, no X-Powered-By, HSTS only in prod; page HTML loads only
  same-origin scripts; build keeps /login and /about static and / as PPR.
- a6dac0c fix(auth): config.jsonc min length 10, lower_upper_letters_digits, secure_password_change,
  email confirmations, TOTP enroll/verify on (rotation stays on). signup.ts min 10 + ASCII
  upper/lower/digit (matches GoTrue), existing-account errors return the "check your email" state,
  check-email screen links to sign-in keeping `next`, login shows "confirm your email" for
  `email_not_confirmed`. READMEs: local Mailpit note + production Auth checklist. Supabase restarted
  with `supabase stop` + `start` (backup kept); auth.users/pets counts 0/0 before and after; GoTrue env
  shows the new values; API check: weak password rejected, new signup without session + Mailpit mail,
  unconfirmed login -> email_not_confirmed (test user deleted). test 286/286, lint, build, db:test
  105/105 PASS.
- 2ecb876 fix(logging): `errorSummary()` in `src/lib/security/log.ts` (4 tests) logs only
  code/name/status/digest; all console.error calls in src/app use it; storage path and filename args
  replaced by document/pet ids. test 290/290, lint, build ok. Pending: `src/lib/pet.ts:38` still logs
  the raw error (outside the authorized edit surface).

### T3b (delegated writer, 2026-12-12)
- Route: delegated direct (one writer). 0009 was developed and checked by running it plus every
  pgTAP file inside one rolled-back psql transaction per file, then applied once with
  `npx supabase migration up` after commit 3 (it was never partially applied, so no 0010).
  auth.users/pets/signup_mode: 0/0/open before and after the migration; violating-row counts
  before the integrity constraints: 0 for all 8 checks.
- bd83189 feat(pets): `pet_members.role` + one-owner partial unique index (earliest member
  backfilled), `is_pet_owner`, owner-only `create_pet_invite`/invite reads, `revoke_pet_invite`
  (`revoked_at`), `remove_pet_member`, `leave_pet`, `transfer_pet_ownership`, owner delete policy
  on pets, `create_pet` sets owner; trigger promotes the earliest member when an owner account is
  deleted. UI: role badges, remove/make-owner per caregiver, pending invites with revoke, delete
  pet (deletes storage objects first), leave for caregivers, inline two-step confirms. pgTAP
  06_owner_role (43) RED then GREEN; 01/03 fixtures now set the owner role. Vitest members/invites.
- b880d45 fix(db): composite FKs `(document_id, pet_id)` for lab_results, diagnoses, study_orders
  (x2), ai_analyses (ON DELETE SET NULL column lists keep pet_id); regimens trigger
  (`cross_pet_reference`); medications.pet_id immutable; documents path/pet check, MIME allowlist,
  immutable path/pet/type trigger. Study actions check document ownership before writes.
  pgTAP 07_integrity (27) RED then GREEN.
- 4404684 fix(auth): `pet_invite_signups` (PK token) written by the volatile hook; revoked
  invites rejected; first-account bootstrap with advisory lock; `get_signup_mode` reports the
  effective mode; column default `invite_only` (existing row untouched); `/auth/confirm`
  (verifyOtp token_hash) + public path + login notice; `emailRedirectTo`; template
  `supabase/templates/confirmation.html`; redirect URL globs; email_sent 30. pgTAP 08 (15) RED
  then GREEN; 05 updated (consumed token). E2E against local GoTrue: bootstrap signup allowed,
  second signup without invite 403; Mailpit link -> /auth/confirm 307 to next with session
  cookie, replay -> /login?confirm=failed; same invite token: first signup ok (row user_id =
  new user), second 403. Test users/pet removed, mode restored to open.
- 33c1632 fix(documents): `sniffMimeType`/`matchesSignature` (11 tests, RED first);
  `createDocument` server action reads the first 16 bytes via signed URL + Range (local storage
  answered 206 with `%PDF-`), deletes the object on mismatch or insert failure; upload form sends
  metadata only. PDF iframe `sandbox="allow-scripts allow-same-origin"`: NOT verified in a
  browser (no headless Chrome; two Chrome extensions connected and none selectable by a worker).
- Checks at the end: pnpm test 315/315, lint ok, build ok, pnpm db:test 191/191 PASS.
- Open: new installs still get `signup_mode = 'open'` because 0007 inserts the row with its old
  default; making fresh installs invite_only needs a change to 0007's insert (outside the
  authorized surface) or a decision to update existing rows. Direct PostgREST document inserts
  skip the signature check (README limitation). T4 should verify the PDF sandbox in Chrome and
  Firefox and the owner UI end to end.

### T4 follow-up fixes (delegated writer, 2026-12-12)
Route: delegated direct (5 independent fixes across migrations, auth, documents, docs).
- 88b8eab `fix(storage): forbid overwriting uploaded documents`: 0010 drops the
  `members update documents` storage policy (0001), so no update/upsert can replace a file after
  its signature check. New `supabase/tests/09_storage.test.sql` (4 asserts: policy gone, member can
  read, member update returns no rows, object unchanged). Applied with `npx supabase migration up`.
- 07b92b3 `fix(auth): build confirmation links from the site URL`: template link is
  `{{ .SiteURL }}/auth/confirm?token_hash=...&type=email&next={{ .RedirectTo }}` (Supabase docs
  pattern); `emailRedirectTo` is now `<origin><safe next path>`; `/auth/confirm` keeps only the
  path/query/hash of an absolute `next` via `safeNextPath`, so a SITE_URL fallback lands on `/`.
  RED observed (3 failing confirm tests) before GREEN. Local template needs a stack restart to load.
- 4a96120 `fix(documents): only clean up files that this upload created`: new
  `src/lib/documents/cleanup.ts` (`canRemoveRejectedUpload`, `isUniqueViolation`, 5 tests, RED
  observed); cleanup requires a single file directly in the pet folder with no `documents` row
  referencing it (lookup failure = no delete), and is skipped on 23505.
- 923de4d `fix(documents): restore PDF preview and add open-in-new-tab link`: sandbox removed
  with rationale comment; visible "Abrir en una pestaña nueva"/"Open in a new tab" link
  (`target=_blank rel="noopener noreferrer"`). Not verified in a real browser.
- 7eefa41 `docs(readme): extend production security checklist` (ES + EN): invite_only SQL for
  pre-0009 databases, NEXT_PUBLIC_SITE_URL required, SiteURL template + `https://domain/**`
  redirect URLs, caregivers can delete records/files, shared per-server-IP rate limit + CAPTCHA,
  migration list gains 0010.
- Checks after each commit: pnpm test (final 321/321), pnpm lint ok, pnpm build ok;
  pnpm db:test 195/195 PASS.

## Next step
Re-verify the T4 follow-up fixes: PDF preview in Chrome/Firefox, confirmation email end to end after restarting the local stack (template change), then RDD review of the fix commits.
