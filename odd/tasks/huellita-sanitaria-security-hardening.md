# Huellita Sanitaria — security hardening audit

## Objective
Deep security review of the whole app before publishing: vulnerabilities, weak spots, gaps,
backdoors, insecure defaults, and known exploited vulnerabilities in the frameworks and
dependencies we use. Fix what is found.

## Constraints
- User budget: leave at least 5% of the session's tokens free (advisory; the parent keeps
  delegations bounded and its own context thin; no runtime telemetry is available).
- Local Supabase has user test data: no `db:reset`; new migrations via `npx supabase migration up`.
- No `.env*` reads or writes. Repo stays private; no push without the user.

## Tasks
- [x] T1 Code and configuration audit (read-only, delegated explorer): auth, RLS, storage, server actions, proxy, headers, uploads, XSS, CSRF, SSRF, open redirects, secrets, logging, dependency hygiene, Supabase config
- [x] T2 Known vulnerabilities research (read-only, delegated researcher): CVEs/advisories, especially actively exploited, for Next.js, React/RSC, Supabase libs/CLI/auth, other deps
- [ ] T3a Dependencies, headers, auth config, info leaks (delegated writer)
- [ ] T3b Owner role, access revocation, cross-pet integrity, invite/signup hardening, upload checks (delegated writer)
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

## Next step
T1 and T2 in parallel.
