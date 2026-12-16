# Discover audit before changes

The working tree was clean. Reviewed tracked sources, route mounts, Axios calls, models, migrations, build files, environment examples and CI. No generated Prisma client was tracked. No existing environment or database needed for baseline checks.

## Verified findings

| Area | Baseline and evidence |
| --- | --- |
| Build | Node 26.14.0. Locked installs succeeded after sandbox DNS retry. Prisma generation and backend tsc --noEmit passed. No output directory configured for dist/server.js used by start and Docker. Both frontend build and lint failed on escaped template literals in JobDiscoveryPanel and JobDetails. |
| Accounts | Registration, bcrypt, seven-day cookie, login, profile, location, settings and logout wired. GET /api/auth/me has no ID. Bootstrap uses /api/user/profile. Login omits memberships. Raw Axios error logs can include passwords. No origin enforcement or auth throttle. Compose uses fixed signing key and production settings over HTTP. |
| Discovery | MapLibre coordinate order and Haversine correct. Rebuilt DOM markers interpolate untrusted HTML. No list fallback or useful request errors. Registration sends coordinates to public Nominatim. Company tabs wired but incomplete locations, misleading counts and verified members blocked from management. |
| Jobs | List filters partially wired. Detail queries spread a function without invoking it. Path company can be overridden in list query. No external text city filter. Saved rows unique but hidden on expiry, no detail unsave. Application creation blocks external jobs, recruiter updates allow arbitrary terminal changes. |
| Management | Owner created transactionally. Location demotion and concurrent writes threaten primary invariant. Public-only dashboard cannot manage drafts or paused jobs. Member upsert can replace owner, last-owner checks race. Suspension inconsistently enforced. |
| Claims | Pending queue wired. Self-review, conflicting approvals, claims on owned firms possible. Approval automatically verifies. No separate verification operation. |
| Provider | Exact IDs refresh, but fingerprints suppress distinct jobs, name-only company matching, inferred offices and fabricated defaults. Unchecked JSON and one bad row can interrupt a run. |
| Persistence | Four migrations. Historical external migration drops claim appliedAt and changes WorkMode, review legacy data before upgrades. Cascades can erase history. No company delete endpoint. |
| QA | Six mapper/fingerprint tests passed. CI lacks PostgreSQL, HTTP, browser and container checks. Unmounted health route duplicates server check. ProfileBadge empty. Docker engine initially unavailable. |

## Suggested improvements

Use clustered features, provider-configurable tiles, accessible fallbacks, explicit application transitions, company-scoped write serialization, fixtures and separate operational readiness checks. Consider viewport paging beyond 500 companies and multi-instance throttling when scaling. See FINAL_REVIEW.md for subsequent evidence.
