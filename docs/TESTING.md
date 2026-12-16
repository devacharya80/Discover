# Verification

## Isolated local suite

Use Node 24, Docker Desktop and a free port 55439. The following PowerShell session creates a new local test container. Choose a different container name if that name already exists. The database and tests are **only for fictional data**. The tests add accounts and records on every run and never reset a database. Stop the container after testing. Keep the generated password in this process only.

~~~powershell
$env:POSTGRES_PASSWORD = node -p "require('node:crypto').randomBytes(32).toString('hex')"
docker run -d --name discover-test -p 127.0.0.1:55439:5432 -e POSTGRES_PASSWORD -e POSTGRES_DB=discover_test postgres:17-alpine
docker exec discover-test pg_isready -U postgres -d discover_test
~~~

Wait for accepting connections, then run from the repository root:

~~~powershell
$env:DATABASE_URL = "postgresql://postgres:$($env:POSTGRES_PASSWORD)@127.0.0.1:55439/discover_test"
$env:NODE_ENV = "test"
cd backend
npm.cmd ci
npx.cmd prisma generate
npx.cmd prisma validate
npx.cmd prisma migrate deploy
npx.cmd prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script
npm.cmd run build
npm.cmd test
npm.cmd run test:db
npm.cmd run seed:demo
cd ../frontend
npm.cmd ci
npm.cmd run build
npm.cmd run lint
npx.cmd playwright install chromium
npm.cmd run smoke
cd ..
docker stop discover-test
~~~

On Windows with Edge installed, set **$env:BROWSER_CHANNEL = "msedge"** instead of downloading Chromium. Use a fresh shell for normal development. Smoke starts local Vite and compiled Express on ports 5174 and 5001. It blocks HTTPS requests, including OSM, and uses a rendered GeoJSON pin. CI uses Chromium with a PostgreSQL service. Local browser verification used Edge. Unit and database tests do not contact Adzuna.

## Optional demo

For manual use create a fresh local **discover_demo** database, configure backend/.env, apply migrations, then run **npm.cmd run seed:demo** from backend. Only localhost or 127.0.0.1 and databases named discover_demo or discover_test are accepted outside production. Reruns skip the existing demo set. Set DEMO_PASSWORD privately before the first seed only if you need to sign in as fictional users. Without it seeded users have no password. Use a unique 16-72 byte local value. All five demo accounts share that value, including the platform admin. Never expose this database or server publicly.

| Address | Purpose |
| --- | --- |
| owner@discover.invalid | Demo Orchid owner |
| manager@discover.invalid | Company admin |
| recruiter@discover.invalid | Recruiter |
| candidate@discover.invalid | Reviewing and shortlisted examples |
| admin@discover.invalid | Platform administrator |

## Manual checks

1. Deny geolocation, search Bengaluru, select an office and open the profile. Test multiple offices, overlapping points and the mobile list. Allow location separately and compare approximate distance with the selected office.
2. Search Demo Orchid, open Jobs, filter internships, save the sample job, refresh, unsave, apply and withdraw. Try the expired job by ID. The demo external link is a placeholder, never a real application.
3. As owner, create and switch a primary office. Check deletion of an assigned office is refused. As recruiter, publish a draft, pause it, check absence from public details, then reopen it. Move an applicant through review. Check a different company's account is refused.
4. Submit a claim on Demo Juniper. Review as the platform admin after separately checking evidence. Refresh the claimant profile. Confirm the badge remains absent until independent verification. Check that rejection history remains in the profile.
5. Check missing credentials in the admin dashboard. Only run a live import with authorized keys and provider permission. Test live tiles and mobile devices separately.
