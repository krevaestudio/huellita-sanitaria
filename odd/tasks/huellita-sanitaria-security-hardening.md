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
- [ ] T1 Code and configuration audit (read-only, delegated explorer): auth, RLS, storage, server actions, proxy, headers, uploads, XSS, CSRF, SSRF, open redirects, secrets, logging, dependency hygiene, Supabase config
- [ ] T2 Known vulnerabilities research (read-only, delegated researcher): CVEs/advisories, especially actively exploited, for Next.js, React/RSC, Supabase libs/CLI/auth, other deps
- [ ] T3 Fixes for confirmed findings (delegated writer), with tests
- [ ] T4 Independent verification of the fixes

## Progress / evidence
- Branch: fix/security-hardening (from main at 3c90dd9).

## Next step
T1 and T2 in parallel.
