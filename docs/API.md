# Discover API

Base URL: `http://localhost:5000/api`

All authenticated endpoints use the `token` HTTP-only cookie created by login/register.

## Public endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Process liveness |
| GET | /ready | PostgreSQL connectivity |
| GET | /company | Search active companies |
| GET | /company/:id | Company details |
| GET | /company/:companyId/locations | Company locations |
| GET | /company/:companyId/jobs | Active company jobs |
| GET | /company/:companyId/job/:jobId | Active company job |
| GET | /jobs | Global active-job discovery |
| GET | /jobs/:jobId | Active job details |
| GET | /members/companies/:companyId | Public company team |

## Authentication

| Method | Endpoint |
|---|---|
| POST | /auth/register |
| POST | /auth/login |
| POST | /auth/logout |
| GET | /auth/me |

## Authenticated user operations

| Method | Endpoint |
|---|---|
| GET | /user/profile |
| PATCH | /user/profile |
| POST | /jobs/:jobId/apply |
| GET | /applications/user/applications |
| PATCH | /applications/user/applications/:id/withdraw |
| GET | /saved-jobs |
| GET | /saved-jobs/ids?ids=id1,id2 |
| POST | /jobs/:jobId/save |
| DELETE | /jobs/:jobId/save |
| POST | /claims/companies/:companyId |
| GET | /claims/user |

## Company management

Company owners/admins/recruiters can publish jobs. Owners/admins can update company data, locations, and members.

| Method | Endpoint |
|---|---|
| GET | /company/:companyId/manage/jobs?page=1 |
| GET | /members/companies/:companyId/manage |
| POST | /company |
| PATCH | /company/:id |
| POST | /company/:companyId/locations |
| PATCH | /company/:companyId/locations/:locationId |
| DELETE | /company/:companyId/locations/:locationId |
| POST | /company/:companyId/jobs |
| PATCH | /company/:companyId/job/:jobId |
| GET | /applications/companies/:companyId/applications |
| PATCH | /applications/companies/:companyId/applications/:applicationId |
| POST | /members/companies/:companyId |
| PATCH | /members/companies/:companyId/:memberId |
| DELETE | /members/companies/:companyId/:memberId |
| GET | /claims/companies/:companyId |

## Admin

Only users with `role=ADMIN` can review company claims and trigger Adzuna ingestion.

| Method | Endpoint |
|---|---|
| GET | /claims/admin/pending |
| PATCH | /company/:id/verification |
| PATCH | /claims/:claimId |
| POST | /jobs/ingest/adzuna |

## Job query parameters

`GET /jobs` and company job listing support:

- `page`
- `limit` (1-50)
- `search`
- `city`
- `type`
- `mode`
- `experienceLevel`
- `sortBy=createdAt|salaryMin|salaryMax|title`
- `sortOrder=asc|desc`

Public job endpoints return ACTIVE, non-expired jobs of ACTIVE companies. Optional companyId on global listing. The path wins on company routes. Results return data plus pagination with page, limit, total, totalPages, hasNextPage and hasPreviousPage. The management list returns only platform jobs in all states, 25 per page.

## Error format

Validation errors may include:

```json
{
  "message": "Invalid job data",
  "errors": {
    "title": ["Job title should have at least 2 characters"]
  }
}
```

Authentication failures return HTTP 401. Authorization failures return HTTP 403. Missing resources return HTTP 404. Duplicate state transitions normally return HTTP 409.

## Request contract

Use JSON and credentials. Every POST, PATCH, PUT or DELETE requires the exact Origin configured in FRONTEND_URL, even from scripts. Request limit 96 KiB. Login and registration share 25 requests per client IP per ten-minute process window. HTTP 429 indicates throttling. Typical successes return {data, message}, with message optional. Creation normally returns 201. Logout returns a message and clears the browser cookie. Errors use {message, errors?}.

- Register with {name, email, password, confirmPassword, location?}. Passwords need at least 8 characters and at most 72 bytes. Login takes {email, password}. Both set the cookie and return a public account. GET /auth/me returns id, email, name and role. Profile also returns location and companyMembers. PATCH /user/profile accepts name and/or location. Initial address requires address, city, state and pincode. Country defaults to INDIA. Coordinates are optional numbers.
- GET /company accepts search, industry and city. Results include companyLocations and active job counts, up to 500 companies per page (page starts at 1). Create a company with {name, industry, description, website?, logoUrl?, foundedYear?, companySize?}. Company updates accept subsets. Website and logo must be HTTP(S) without embedded credentials or null. Status and verification are outside this payload.
- POST a location with {name, address, city, state, country?, pincode, latitude?, longitude?, isPrimary?}. Address minimum 10 characters, pincode six Indian digits without a leading zero. Send both coordinates together or null both. PATCH {isPrimary:true} to switch. Linked jobs block deletion.
- Example POST /company/:companyId/jobs:

~~~json
{"title":"Junior developer","description":"Maintain internal tools","type":"FULL_TIME","mode":"HYBRID","experienceLevel":"JUNIOR","skills":["React"],"status":"DRAFT"}
~~~

  Omitted status creates ACTIVE. Optional locationId must belong to the company. salaryMin and salaryMax are nonnegative integers. expiresAt accepts a future ISO date-time. PATCH a subset, including status ACTIVE, PAUSED, CLOSED, ARCHIVED or DRAFT. Null clears salary bounds, office or expiration.
- Apply, save, unsave and withdraw need no body. Compatibility aliases include POST /applications/jobs/:jobId/apply and POST or DELETE /saved-jobs/:jobId. GET /saved-jobs returns rows with nested job including unavailable records. GET /saved-jobs/ids accepts up to 100 comma-separated IDs. Recruiter PATCH takes {status} per [transition rules](ARCHITECTURE.md).
- Member POST takes {email, role?} default RECRUITER. PATCH takes {role}. Public members include name, membership ID, date and role. The manage endpoint also includes email and user ID.
- Submit a claim with no body. Review with {status} APPROVED or REJECTED. Independent verification takes {verificationStatus} VERIFIED, REJECTED or PENDING. No public role provisioning.
- Ingest with {country?, what?, where?, page?, pages?}. Country is a two-letter code, page 1 to 1000, pages 1 to 5. Returns fetched, inserted, updated, invalid, skipped, failed and failedPages. Missing credentials return 503. First-page upstream failure returns 502. A later failure stops pagination and increments failedPages.

Signed-in POST /company/:id/research accepts JSON with topic company or people. It returns public source titles, excerpts and links. Missing Tavily configuration returns 503.
