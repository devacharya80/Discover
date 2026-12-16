# Discover

Explore companies on a MapLibre map or search the same records by city, industry and name. Open a profile to see offices, jobs and public team names. Job seekers can save jobs, apply on Discover and withdraw eligible applications. Adzuna ads link out to the provider. Discover does not record a submission on another site.

React 19, Vite, Tailwind and Axios talk to Express 5, Zod and Prisma 7 on PostgreSQL. Use Node 24 and npm. Local development needs no external API keys.

## Run locally with Docker Desktop

Use a new Compose project for an isolated first run. PowerShell from the repository root:

~~~powershell
$env:POSTGRES_PASSWORD = node -p "require('node:crypto').randomBytes(32).toString('hex')"
$env:JWT_SECRET = node -p "require('node:crypto').randomBytes(48).toString('hex')"
docker compose -p discoverlocal up --build -d --wait
docker compose -p discoverlocal ps
Invoke-RestMethod http://localhost:5000/api/ready
~~~

Open [Discover](http://localhost:5173). Use localhost consistently. Ports 5173, 5000 and 5432 must be free. The local stack uses a persistent PostgreSQL volume, starts migrations automatically, then starts Nginx after API readiness. Stop with **docker compose -p discoverlocal stop**. Generate the database password only on first setup. Keep POSTGRES_PASSWORD and JWT_SECRET in the ignored root .env for future runs. For existing volumes supply the original database password. Use URL-safe values. Keep the signing key stable between runs to preserve sessions. Local Compose credentials and HTTP settings are for development only.

A fresh database starts empty. Register, skip location if desired, then choose Profile, Create a company, Locations and Post job. Give the office valid coordinates to appear on the map. Set the job status to ACTIVE to publish. See [Testing](docs/TESTING.md) for isolated demo data.

## Run from source

Use a new local PostgreSQL database or review [migration precautions](docs/DEPLOYMENT.md) first. Copy backend/.env.example to backend/.env only if absent. Supply DATABASE_URL and an independently generated JWT_SECRET of at least 32 random characters. Keep credentials outside Git. The backend loads its environment from its working directory.

~~~powershell
cd backend
npm.cmd ci
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npm.cmd run dev
~~~

In another terminal:

~~~powershell
cd frontend
npm.cmd ci
npm.cmd run dev
~~~

Frontend defaults to http://localhost:5000/api. For overrides see frontend/.env.example. The session endpoint is GET /api/auth/me. The UI restores the full account using GET /api/user/profile. For a built API run npm.cmd run build then npm.cmd start inside backend.

## Operations

- [Architecture and roles](docs/ARCHITECTURE.md)
- [API routes and payloads](docs/API.md)
- [Adzuna, maps and credential recovery](docs/EXTERNAL_INTEGRATIONS.md)
- [QA and seed instructions](docs/TESTING.md)
- [Deployment checklist](docs/DEPLOYMENT.md)
- [Baseline audit](docs/COMPLETION_AUDIT.md) and [review results](docs/FINAL_REVIEW.md)

No production deployment is included. Read the review limitations before using real data.
