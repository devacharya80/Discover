# External services and credential recovery

Reviewed runtime URLs, environment reads, build contexts, browser APIs, provider code, tests and Compose on 15 December 2026. Neither package had a local .env file. This inventory does not establish whether credentials exist in a shell, provider dashboard or remote secret store. The follow-up local run used authorized Adzuna credentials for Bengaluru and Hyderabad. Adzuna and optional Tavily research require separate API accounts.

## Adzuna Jobs API

**Optional and implemented.** The API imports ads from https://api.adzuna.com/v1/api. Backend files under src/jobs include providers/adzuna.provider.ts, ingestion/adzuna.ingestion.ts, ingestion/run-adzuna.ts, parsers/adzuna.parser.ts, mappers/adzuna.mapper.ts, validators/external-job.validator.ts, deduplication/job.deduplication.ts and resolution/company.resolver.ts. Also see backend/src/controller/external-job.controller.ts, backend/src/routes/jobs.route.ts, docker-compose.yml, frontend/src/api/admin.api.ts, pages/Admin.tsx, components/Attribution.tsx, components/JobDiscoveryPanel.tsx, pages/JobDetails.tsx and pages/profilePage/components/SavedJobs.tsx.

**Recover** ADZUNA_APP_ID and ADZUNA_APP_KEY via [developer login](https://developer.adzuna.com/login). Use the portal's password reset if necessary. Review the registered application's credentials. For lost, unavailable or compromised keys request revocation and replacement from Adzuna through its [developer portal](https://developer.adzuna.com/) or the contact route in the [terms](https://developer.adzuna.com/docs/terms_of_service). [Register](https://developer.adzuna.com/signup) for first access. Do not create multiple accounts to exceed limits. Update the backend secret store and restart. Compose takes the two variables from the invoking environment or root Compose environment file. Never expose keys through VITE variables or log provider URLs. No keys are shipped. Keep the root .env file out of Git.

**Configuration and tests.** CLI accepts ADZUNA_COUNTRY (in), ADZUNA_PAGE (1), ADZUNA_PAGES (1), ADZUNA_WHAT (software engineer) and optional ADZUNA_WHERE. The API accepts the equivalent request fields documented in [API](API.md). The dashboard uses India. Without credentials use platform jobs, demo rows, **npm run test** and **npm run test:db**. Missing keys return 503 to authorized callers. With permission, run **npm run ingest:adzuna** from backend for one page twice. Compare stable provider IDs, updated lastSeenAt, original firstSeenAt and counts. Check rejected rows and destination links. The CLI assumes trusted shell and database access. There is no scheduler.

**Data and restrictions.** Each search requests 20 rows. Timeouts are 15 seconds per attempt. HTTP 429 allows up to two bounded retries. Delays over eight seconds or nonnumeric Retry-After stop retries. Repeated exact IDs refresh active records for 30 days from observation. Absence on a partial page never closes other ads. Existing inactive rows are skipped. Fingerprints do not merge ads. The provider has no reliable employer identifier in the consumed response, so separate ads can mean separate provisional company records. Text and coordinates describe a listing, never proof of an office. Mode, experience and skill extraction are heuristic. Only explicitly non-predicted salary bounds are shown, rounded to integers. Currency and pay period are not inferred. New ads require HTTPS redirect URLs on recognized Adzuna domains. Check country-specific redirect domains before rollout.

The [Adzuna terms](https://developer.adzuna.com/docs/terms_of_service) describe a free evaluation tier, account-specific limits and a restricted 14-day organizational trial. Confirm the required licence for ongoing organizational, revenue or lead-generating use. Each ad needs linked Adzuna attribution at least 116 by 23 pixels. The UI provides a linked label, retains the redirect and omits predicted pay. Remove provider data from public pages on termination. **Production pending** account, licence, attribution review, quota and live schema checks.

### Refresh the local city results

With the discoverlocal backend running and keys supplied to Compose, run from Command Prompt:

~~~cmd
docker exec -e ADZUNA_WHERE=Bangalore discoverlocal-backend-1 node dist/jobs/ingestion/run-adzuna.js
docker exec -e ADZUNA_WHERE=Hyderabad discoverlocal-backend-1 node dist/jobs/ingestion/run-adzuna.js
~~~

Each command calls the provider and updates the local database. The company map shows active listing coordinates as approximate job areas. The company and job filters recognize Bangalore and Bengaluru. Ads without coordinates remain searchable. A shared map point can represent multiple ads.

## MapLibre GL JS

**Used for the map.** frontend/src/components/Map.tsx, frontend/package.json and frontend/src/index.css. Free open-source WebGL renderer, bundled worker and stylesheet. No hosted MapLibre API, registration, access token, billing account or vendor environment variable. See [MapLibre documentation](https://maplibre.org/maplibre-gl-js/docs/). Keep licence notices. The company list works without a map. Run the browser smoke test and click a pin to check worker loading. Suitable for production with supported browsers and a compliant tile source.

## OpenStreetMap Foundation standard raster tiles

**Default basemap.** frontend/src/components/Map.tsx requests https://tile.openstreetmap.org/{z}/{x}/{y}.png directly from the browser. frontend/.env.example, frontend/Dockerfile and docker-compose.yml support optional build-time VITE_TILE_URL and VITE_TILE_ATTRIBUTION. These are public, trusted build inputs. Change both for a replacement host. Never embed a private credential. There is no replacement provider configured.

No registration, recovery or key. Free community capacity is best effort. Keep linked attribution visible, browser referrer and normal cache behavior. No offline packs, prefetch, bulk downloads or cache bypass. See the [tile policy](https://operations.osmfoundation.org/policies/tiles/) and [copyright notice](https://www.openstreetmap.org/copyright). For local fallback use the list, or a permitted raster endpoint. Test normal interactive panning, network response and attribution. Browser smoke intentionally blocks the network tiles. **Conditional production use** only within policy. Arrange capacity or self-host for significant traffic. The host receives tile coordinates and ordinary request metadata.

## Browser Geolocation API and geocoding

**Optional.** frontend/src/components/Map.tsx and frontend/src/components/register/UserLocationRegister.tsx use navigator.geolocation. No developer key, paid account, registration, environment variable or geocoder. Browser or OS location services are implementation-dependent. Ask only after a user action. Use HTTPS or local trusted contexts and respect permission denial. See [Geolocation API](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API). Test allow and deny. Map defaults to Bengaluru and supports city text search. Users can skip registration location or type manually. Map coordinates stay in memory while confirmed registration coordinates may be stored with the profile. Provide appropriate privacy and retention disclosures before launch.

**Nominatim is no longer called.** The prior registration reverse lookup was removed to avoid transmitting precise coordinates to a third party. No recovery or quota applies to current code. No Google Maps, Mapbox, other geocoding, OAuth, email, analytics, upload or payment SDK was found.

## Other outbound references

Company logos load from user-specified HTTP(S) URLs in CompanyHeader.tsx and JobDetails.tsx. Websites and external application links are browser navigation. No Discover API credentials or vendor account apply. Remote images may disclose visitor metadata, fail or be blocked as mixed content. Prefer trusted HTTPS hosts and review logo permissions. Missing logos use icons. Test invalid schemes and missing URLs. Example domains in seed and tests are placeholders only.

npm, Prisma engine downloads, Docker image registries, Playwright browser downloads and GitHub Actions are development or CI dependencies referenced in package manifests, Dockerfiles, Compose, prisma.config.ts, frontend/smoke.mjs and .github/workflows/ci.yml. Public dependency installs need network access or cached artifacts. No custom registry keys or GitHub runtime API are configured. Account limits vary. Test with locked installs, Prisma generation and local image builds. No remote workflow or credential change was made.

## Application infrastructure, separate from API credentials

| Variable | Scope and action |
| --- | --- |
| DATABASE_URL | Mandatory backend and Prisma PostgreSQL URL. See backend/src/lib/prisma.ts and backend/prisma.config.ts. Obtain it from your database operator. For lost access rotate the role password through the administrator, update the connection secret and restart. No named hosted database was identified. Verify /api/ready and migration status. |
| JWT_SECRET | Mandatory private backend signing material. Generate at least 32 random characters per environment using the README PowerShell command. If lost, replace consistently across instances and sign in again. No recovery provider. |
| NODE_ENV | development locally, test for isolated tests, production enables Secure cookies and requires HTTPS origin. |
| PORT, FRONTEND_URL | API port 5000 and exact allowed origin http://localhost:5173 by default. Use same-site HTTPS in production. |
| VITE_API_BASE_URL | Vite development override only. Defaults to http://localhost:5000/api. Production builds always use /api. |
| POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD | Local database container initialization settings. Compose requires a URL-safe POSTGRES_PASSWORD for the local volume. Never copy into production. Changing initialization variables does not rotate an existing volume's account. |
| DEMO_PASSWORD, BROWSER_CHANNEL | Optional local seed password and smoke browser selection. No production purpose. |

## Office discovery and public research

Office imports use public [OpenStreetMap](https://www.openstreetmap.org/copyright) data under ODbL via [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API). No key. The local database is a snapshot. Respect public server capacity and attribution, and review ODbL redistribution obligations before publication. Export named office nodes and ways with **out body center** in Overpass JSON. From backend with a local DATABASE_URL run **npx tsx src/jobs/ingestion/offices.ts path/to/export.json**. Re-import skips existing OSM element IDs and never replaces claimed data. Supported office tags and city search areas are in the importer. Area labels are approximate when addr:city is absent. Records describe mapped places, not verified employers. Branches and independent Adzuna profiles may repeat a name.

[Optional Tavily Search](https://docs.tavily.com/documentation/api-reference/endpoint/search) uses TAVILY_API_KEY from the root .env for Compose or backend/.env for standalone use. Obtain or rotate through [Tavily](https://app.tavily.com/). Check credit limits and billing before enabling. Recreate the backend after adding a key. Company and People tabs offer explicit signed-in searches for public sources. Only company name, city and search topic leave the backend. No automatic profile changes. In-memory cache lasts 24 hours with 6 uncached requests per account and 30 per instance per hour. See backend/src/services/research.ts and frontend/src/components/Research.tsx. Test with npm test and then an authorized live search. Without a key the database profiles remain available.
