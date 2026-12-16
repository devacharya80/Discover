# Discover

**Location-based job discovery and company management platform**

[Live application](https://discover-liart.vercel.app/) · [Architecture](docs/ARCHITECTURE.md) · [API reference](docs/API.md) · [Testing](docs/TESTING.md) · [Deployment review](docs/DEPLOYMENT.md)

Discover brings company locations, jobs, and application workflows into one React application backed by Node.js, Express, PostgreSQL, and Prisma. Job seekers can explore a MapLibre map, search companies and jobs, save opportunities, apply to platform-hosted jobs, and track application status. Recruiters and company administrators manage jobs and review applicants; platform administrators review claims and verification separately.

## Engineering highlights

- **External-job ingestion:** Adzuna multi-page fetching, response validation, normalization, heuristic skill extraction, and transactional updates. Jobs are deduplicated by **provider + external ID**; SHA-256 content fingerprints are stored for diagnostics and are **not** used to merge otherwise distinct listings. External advertisements link to their provider—Discover does not submit applications on third-party websites.
- **PostgreSQL data modeling:** 10 Prisma models with migrations, relational constraints, composite indexes, unique keys, and transactions. APIs support server-side filtering, stable pagination, and database-backed job/application workflows.
- **Authentication and role permissions:** JWTs stored in HTTP-only cookies, password hashing, Zod-validated requests, and separate platform, company-owner, company-admin, recruiter, and user privileges.
- **Geospatial discovery:** MapLibre with GeoJSON markers/clusters, opt-in browser geolocation, and approximate Haversine distance calculations. Employer-provided listing locations are not presented as verified offices.
- **Local infrastructure and CI:** Docker Compose runs frontend, Express API, and PostgreSQL for local development; GitHub Actions checks backend TypeScript, Prisma, unit/database tests, frontend build/lint, and a browser smoke test.

## Technology

| Layer | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, MapLibre GL |
| Backend | Node.js 24, Express 5, TypeScript, Zod |
| Database | PostgreSQL, Prisma 7 |
| Authentication | JWT, HTTP-only cookies, password hashing, role-based authorization |
| Infrastructure | Docker Compose, GitHub Actions CI |
| External data | Adzuna API (optional credentials; provider terms apply) |

## How it fits together

```text
React + MapLibre
       |
       v
Express API -> Zod validation -> Services / authorization
       |                                  |
       +----------------------------> Prisma -> PostgreSQL
                                          ^
                                          |
                          Adzuna ingestion (optional, admin/CLI)
```

**Deployment status:** The repository lists a [Vercel frontend](https://discover-liart.vercel.app/). Its deployment documentation was originally written as a pre-release checklist; public availability does not establish production readiness. Before real-user rollout, validate the complete frontend/API/database flow, migrations, cookies, privacy controls, external-provider licensing, attribution, and operational checks in [the deployment guide](docs/DEPLOYMENT.md). Local Docker setup remains intended for development, not a production configuration.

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

**Release note:** The published frontend URL is not a substitute for live API, security, provider-compliance, and operations validation. Read the review limitations before using real data.
