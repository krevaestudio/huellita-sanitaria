# Huellita Sanitaria — account security (password recovery, password change, TOTP)
Objective: let users recover and change their password and protect their account with a second factor (TOTP), enforced by the database, not only by the UI.
Branch: `feat/account-security` (from `fix/signup-bootstrap-confirmation` cf688f2, not merged). Delivery: ask-on-risk. Runners: `pnpm test` (vitest), `pnpm db:test` (pgTAP), `pnpm lint`, `pnpm build`.

## Specs
- S1 Password recovery: "si, agreguemos recuperacion" — a signed-out user asks for a reset link from the login page, gets an email, opens it and sets a new password. The request answers the same whether or not the email has an account.
- S2 Password change: "cambio" — a signed-in user changes their password from an account page. (assumption) The current password is required (`require_current_password`); when Supabase also asks for reauthentication (session older than 24 h, `secure_password_change`), the user gets a code by email and enters it.
- S3 Second factor: "segundo factor" — a user can turn on TOTP (authenticator app) from the account page by scanning a QR code and confirming a code, and turn it off. Signing in with a verified factor asks for the code before entering the app.
- S4 (assumption) S3 is enforced by the database: without the second factor (aal1), a user who has a verified factor cannot read or change pet data through the API, Storage or RPCs, so a stolen password alone is not enough.
- S5 (assumption) No recovery codes in this slice: a user who loses the authenticator must ask the server administrator, who can remove the factor (documented in the README).

## Tasks
- [x] T1 S1 recovery: /forgot-password, recovery email template (token hash → /auth/confirm type recovery), /reset-password, config + README — inline — e736b15
- [x] T2 S2 change password on /account, reauthentication fallback, config `require_current_password` + README — inline — e736b15
- [x] T3 S4 migration 0012 (mfa_satisfied, membership helpers and RPCs require it) + pgTAP — inline — Risk: item 2 — f3f0b28, a0770c5
- [x] T4 S3 TOTP UI: enroll/disable on /account, /login/mfa challenge; sign-in and /auth/confirm redirect sessions with a verified factor, pages fall back via mfa_satisfied — inline — Risk: item 2 — e736b15
- [x] T5 Independent verification (Risk item 2) — delegated verifier — no blockers; U1 closed by parent probe; A1 fixed in 90ef96a with the verifier probes

## Log
- L1 (2026-12-12, user) "si, agreguemos recuperacion, cambio, y segundo factor"
- L2 Context: e2e found no UI for password change, recovery or MFA; Supabase config already has secure_password_change and TOTP enroll/verify enabled. GoTrue v2.199.0, supabase-js updateUser supports current_password and nonce.
- L3 Decision (S4): UI-only MFA is bypassable with direct API calls, so the check goes into is_pet_member/is_pet_owner (used by every pet policy, Storage and owner RPCs) plus the RPCs that only check auth.uid().
- L4 Decision (T4): no proxy check per request (getAuthenticatorAssuranceLevel reads session.user from cookies and logs the insecure-user warning on every request; the rpc would add a DB round trip per request). Redirect at session creation (signIn, /auth/confirm via user.factors) plus a fallback in getCurrentPet (no visible pet), /account and /reset-password via rpc mfa_satisfied; the database enforces regardless.
- L5 Evidence: GoTrue v2.199.0 codes probed with a throwaway user: wrong current password → current_password_invalid; missing → current_password_required; session older than 24 h → reauthentication_needed before checking the current password; a failed attempt with a nonce uses the nonce up (next try → reauthentication_not_valid), so the form hides the code field after any failure.
- L6 Checks (2026-12-12): tsc, lint, vitest 376, pgTAP 243, build OK. Browser e2e with a throwaway account: wrong/right current password, TOTP enroll, sign-in → /login/mfa (aal1 blocked from / and /account), wrong/right code, forgot password → email → code → reset without current password, reused link → expired notice, TOTP disable. Throwaway user deleted.
- L7 Verifier (2026-12-12): S1-S5 met, no blockers. U1 (can aal1 enroll/unenroll/change password?) probed by the parent against local GoTrue with a throwaway user with a verified factor: enroll 403, unenroll 422, password change 401, recovery-session password change 401 and unenroll 422, all insufficient_aal; mfa_satisfied false. A1 (reset email limit revealed accounts) fixed in 90ef96a. Advisories kept: A2 mfa_satisfied evaluated per row (performance only), A3 TOTP attempts rely on GoTrue rate limits, A4 UI fallback fails open (DB still enforces). Checks: vitest 384, pgTAP 265.
- L8 RDD review (2026-12-13, user granted): lenses risk + reliability, approved and acknowledged (lineage review-70f005d19347af55, base cf688f2..72a9881). Advisory R3-001 fixed: the password form submits by hand so React does not clear the passwords after an error or when the emailed code is asked; browser check of the >24 h session flow (code asked, fields kept, code accepted, fields cleared after saving) with a throwaway user (deleted). R1-001 (UI fallback fails open) and R1-002 (TOTP attempts rely on GoTrue limits) kept as advisories.
