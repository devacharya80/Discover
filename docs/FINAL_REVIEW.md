# Discover owner review

## A. Project

Discover now supports location-first discovery, company and job search, saved jobs, native applications and recruiter review, company administration, separate ownership and verification decisions, and optional external ads. Evidence below covers a local review build. Live service validation and operational controls remain release gates.

## B. Baseline

See [completion audit](COMPLETION_AUDIT.md). Existing models, Axios clients, auth flows, routes and services were retained. The initial frontend failed parsing. The API build output, public detail eligibility, role changes, untrusted map HTML and verification handling needed correction. Git was initially clean.

## C. Changes

- Backend and security. Separated Express app and listener, fixed dist output, added readiness and disconnect, standardized safe errors, checked exact write origins, limited auth requests, checked current accounts and constrained JWT verification. Retained GET /api/auth/me and profile hydration. Removed raw auth error logging.
- Company and job workflows. Shared active-company eligibility, stable paged searches, nonpublic management queries, application transitions, scoped membership and last-owner checks, serialized company claims and office writes. Public people expose only name and membership metadata. Recruiter results omit candidate home addresses.
- Frontend. Clustered GeoJSON and clickable previews, responsive list, filters, save state after refresh, company locations and draft management, claims history and admin verification. Removed public reverse geocoding.
- Data. Preserved migration history. Added UNKNOWN enum values, changed company size default, restricted company deletion with jobs and enforced one primary flag at most. New seed only creates fictional data in explicitly named local databases. External ingestion validates responses, keeps listing locations separate, avoids speculative company merges and refreshes exact IDs transactionally.
- QA and docs. Added provider cases, HTTP tests, a Playwright journey, service-backed CI, container checks, [system design](ARCHITECTURE.md), [API contracts](API.md), [testing](TESTING.md), [operations](DEPLOYMENT.md) and [credentials](EXTERNAL_INTEGRATIONS.md).

## D and I. File inventory and Git status

Snapshot from git status --short -uall. M means modified in the worktree and ?? means created locally. No files deleted. No index changes, commits, remote Git operations, pull requests or deployments. CI edits are local only. git diff --stat excludes untracked files.

~~~text
 M .github/workflows/ci.yml
 M README.md
 M backend/.env.example
 M backend/Dockerfile
 M backend/package.json
 M backend/prisma/schema.prisma
 M backend/src/controller/application.controller.ts
 M backend/src/controller/auth.controller.ts
 M backend/src/controller/claim.controller.ts
 M backend/src/controller/company.controller.ts
 M backend/src/controller/external-job.controller.ts
 M backend/src/controller/health.controller.ts
 M backend/src/controller/job.controller.ts
 M backend/src/controller/me.controller.ts
 M backend/src/controller/member.controller.ts
 M backend/src/controller/saved-job.controller.ts
 M backend/src/controller/user.controller.ts
 M backend/src/jobs/deduplication/job.deduplication.ts
 M backend/src/jobs/ingestion/adzuna.ingestion.ts
 M backend/src/jobs/ingestion/run-adzuna.ts
 M backend/src/jobs/mappers/adzuna.mapper.test.ts
 M backend/src/jobs/mappers/adzuna.mapper.ts
 M backend/src/jobs/parsers/adzuna.parser.ts
 M backend/src/jobs/providers/adzuna.provider.ts
 M backend/src/jobs/resolution/company.resolver.ts
 M backend/src/jobs/validators/external-job.validator.ts
 M backend/src/lib/jwt.ts
 M backend/src/middleware/auth.middleware.ts
 M backend/src/routes/company.route.ts
 M backend/src/server.ts
 M backend/src/services/application.service.ts
 M backend/src/services/auth.service.ts
 M backend/src/services/claim.service.ts
 M backend/src/services/company.service.ts
 M backend/src/services/job.service.ts
 M backend/src/services/member.service.ts
 M backend/src/services/saved-job.service.ts
 M backend/src/services/user.service.ts
 M backend/src/types/adzuna.types.ts
 M backend/src/types/auth.schema.ts
 M backend/src/types/company.schema.ts
 M backend/src/types/job.query.schema.ts
 M backend/src/types/job.schema.ts
 M backend/tsconfig.json
 M docker-compose.yml
 M docs/API.md
 M frontend/.env.example
 M frontend/Dockerfile
 M frontend/nginx.conf
 M frontend/package-lock.json
 M frontend/package.json
 M frontend/src/api/admin.api.ts
 M frontend/src/api/axios.ts
 M frontend/src/api/company.api.ts
 M frontend/src/api/job.api.ts
 M frontend/src/api/member.api.ts
 M frontend/src/components/JobDiscoveryPanel.tsx
 M frontend/src/components/Map.tsx
 M frontend/src/components/login/Login.tsx
 M frontend/src/components/register/Register.tsx
 M frontend/src/components/register/UserLocationRegister.tsx
 M frontend/src/context/GlobalContext.tsx
 M frontend/src/index.css
 M frontend/src/main.tsx
 M frontend/src/pages/Admin.tsx
 M frontend/src/pages/JobDetails.tsx
 M frontend/src/pages/companyPages/CompanyDetails.tsx
 M frontend/src/pages/companyPages/CompanyManage.tsx
 M frontend/src/pages/companyPages/CompanyMembers.tsx
 M frontend/src/pages/companyPages/CreateCompany.tsx
 M frontend/src/pages/companyPages/components/About.tsx
 M frontend/src/pages/companyPages/components/CompanyHeader.tsx
 M frontend/src/pages/companyPages/components/Jobs.tsx
 M frontend/src/pages/companyPages/components/People.tsx
 M frontend/src/pages/home/Home.tsx
 M frontend/src/pages/profilePage/components/Applications.tsx
 M frontend/src/pages/profilePage/components/MyProfile.tsx
 M frontend/src/pages/profilePage/components/ProfileHome.tsx
 M frontend/src/pages/profilePage/components/SavedJobs.tsx
 M frontend/src/types/company.type.ts
 M frontend/src/types/job.type.ts
 M frontend/vite.config.ts
?? backend/.dockerignore
?? backend/prisma/migrations/20261215000000_integrity/migration.sql
?? backend/prisma/migrations/20261215000001_constraints/migration.sql
?? backend/src/app.ts
?? backend/src/jobs/ingestion/offices.ts
?? backend/src/jobs/providers/adzuna.provider.test.ts
?? backend/src/lib/http.ts
?? backend/src/seed.ts
?? backend/src/services/access.ts
?? backend/src/services/research.test.ts
?? backend/src/services/research.ts
?? backend/tests/integration.ts
?? docs/ARCHITECTURE.md
?? docs/COMPLETION_AUDIT.md
?? docs/DEPLOYMENT.md
?? docs/EXTERNAL_INTEGRATIONS.md
?? docs/FINAL_REVIEW.md
?? docs/TESTING.md
?? frontend/.dockerignore
?? frontend/smoke.mjs
?? frontend/src/components/Attribution.tsx
?? frontend/src/components/Research.tsx
?? frontend/src/context/GlobalProvider.tsx
?? frontend/src/utils/url.ts
~~~

## E. Verification log

| Check | Result | Evidence |
|---|---|---|
| Initial npm ci --ignore-scripts | FAIL then PASS | Restricted registry DNS, retried with approved network access |
| Initial backend npm run build -- --noEmit and npm test | PASS | Six unit cases, no runtime coverage |
| Initial frontend npm run build and npm run lint | FAIL | Escaped template literals, fixed |
| Initial docker version | FAIL then PASS | Engine stopped, Docker Desktop started |
| npx prisma generate and npx prisma validate | PASS | Prisma 7.10.0 |
| npx prisma migrate deploy | PASS | All six on fresh Postgres 17 after sandbox connectivity retry |
| npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script | PASS | Empty diff |
| backend npm run build and npm test | PASS | Ten unit cases including Tavily tests |
| backend npm run test:db | PASS | Five subtests plus parent. HTTP auth, role checks, saves, eligibility, transitions, transactions, provider fixture and repeat import. No live keys |
| npm run seed:demo twice | PASS | Repeat run skipped the existing demo set |
| frontend npm run build and npm run lint | PASS | No final lint errors. Worker emitted independently. Vite warned about main chunk size |
| frontend npm run smoke | PASS after fixes | Edge with isolated API and database. Registration, login, clicked rendered map point, profile, company job filter, save and unsave across reload, apply, withdraw, recruiter draft, admin verification and 375px list. Earlier failures revealed missing worker asset, stale button text and canvas sizing |
| docker compose -p discoverqa01a27a69 up --build -d --wait | PASS | Rebuilt images, healthy database and backend, running Nginx. Browser got company HTTP 200, registered and restored protected profile on reload |
| Docker QA stop | PASS | Isolated Compose project and discover-qa-01a27a69 test database stopped. Volumes retained. Docker Desktop left running |
| git diff --check, git status --short, git diff --stat and cached diff | PASS | No whitespace errors or staged files |
| Local Adzuna import and Edge job filters | PASS | 125 listings across 10 searched cities. Bengaluru, Hyderabad, Chennai, Kochi, Visakhapatnam, Puducherry and Mysuru returned jobs in the browser on 16 December 2026 |
| OpenStreetMap office import | PASS | 3,211 offices. Repeat import added zero. Snapshot coverage varies by area and each branch may appear separately |
| Near me and Offices only | PASS | Simulated Bengaluru location. Rakuten India appeared about 0.3 km away with no jobs listed |
| Signed-in live Tavily searches in Edge | PASS | A local QA registration was added. About and People each returned four sources for Rakuten India. Confirmed the first result rendered in each tab. Public results are unverified |
| Physical GPS, hosted CI, real upgrade and production traffic | NOT RUN | Local testing only |

## F. Recovery

Replace the previously shared JWT_SECRET before reuse. The local backend was restarted with a fresh runtime secret. Sign in again. DATABASE_URL, ADZUNA_APP_ID, ADZUNA_APP_KEY and TAVILY_API_KEY worked locally. No mapping key is required by default. See the [full integration inventory](EXTERNAL_INTEGRATIONS.md).

## G. Remaining limitations

- Validate live Adzuna fields, approved destination domains, licence and quota. Provisional profiles can duplicate employer names. Older incorrect merges, inferred offices, predicted salaries and auto-verifications require manual audit. Expiration is a 30-day freshness policy. No external submission tracking or synchronization scheduler.
- Review the historical destructive migration on backups before upgrades. Verify existing offices have exactly one primary when nonempty. The partial unique index blocks duplicate primaries. PostgreSQL emitted a pg driver concurrency deprecation warning during some Prisma operations. Recheck before upgrading pg.
- No full keyboard, assistive technology, Safari/Firefox, physical phone, real GPS or load audit. Some secondary forms still rely on placeholders and generic errors. The map loads up to 40 pages of 500 profiles per query. The map-heavy main bundle is about 1.46 MB uncompressed. Browser smoke validates one mobile width and a subset of role actions.
- Logout clears a cookie without immediate token revocation. Rate limits are per process. Public signup does not verify email ownership. Validate staff identities independently before membership or claim approval. No automated evidence review or administrative audit trail. Verification is manual and edits do not automatically revoke it. No independent security certification.
- Demo and automated test rows are additive. Do not use QA databases as real workspaces. No remote workflow run or live deployment was requested.

## H. Owner checks

At http://localhost:5173 select Companies, choose Near me and allow location access, then select Offices only. Alternatively pan the map and choose Nearest to map centre. Open a company while signed in. On About choose Search company sources and on People choose Find leadership pages. These searches consume Tavily credits on cache misses. Choose Jobs and a city to see imported listings.

Follow [local setup](../README.md), [isolated test commands and manual checklist](TESTING.md), then [deployment prerequisites](DEPLOYMENT.md).

## J. Suggested commits for later owner review only

1. Fix API startup, session handling and errors ? app, controllers, middleware, JWT, server and tsconfig.
2. Protect company ownership and job lifecycle ? Prisma, migrations, services, routes and schemas.
3. Validate and refresh external listings ? jobs modules, provider types and tests.
4. Improve map and applicant workflows ? frontend components, API clients, contexts, pages and types.
5. Verify the stack and document operations ? integration tests, seed, Playwright, manifests, Docker, CI, environment examples, README and docs.

Review dependent groups together before splitting. No staging or commit commands were executed.
