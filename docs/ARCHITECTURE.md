# Architecture

~~~mermaid
flowchart LR
  Browser[React and MapLibre] -->|cookies and JSON| API[Express routes and Zod controllers]
  Browser -->|raster tiles| Tiles[Configured tile host]
  API --> Services[Services and transactions]
  Services --> Prisma --> PostgreSQL
  API -->|platform admin| Import[Ingestion]
  CLI[Trusted CLI] --> Import
  Import --> Adzuna
  Import --> Prisma
~~~

The map and list share filtered companies. Every valid office contributes a GeoJSON point in longitude, latitude order. Clusters expand on click. At high zoom co-located offices appear in one preview. The map defaults to Bengaluru. Browser location is opt-in. Distances are approximate Haversine distances. Profile coordinates are separate from the map session.

## Permissions

| Action | Signed-out | Account | Recruiter | Company admin | Owner | Platform admin alone |
|---|---|---|---|---|---|---|
| Read active listings and public teams | Yes | Yes | Yes | Yes | Yes | Yes |
| Own account, saves, applications, create company, request unowned company | No | Yes | Yes | Yes | Yes | Yes |
| Manage platform jobs and applicants | No | No | Yes | Yes | Yes | No |
| Edit company, offices, read management roster | No | No | No | Yes | Yes | No |
| Add/remove recruiters and read company claims | No | No | No | Yes | Yes | Claims only |
| Promote members or change elevated roles | No | No | No | No | Yes | No |
| Review claims, verify independently, ingest | No | No | No | No | No | Yes |

Company privileges require membership in that active company. No last-owner removal or demotion. Company writes lock its row before checking dependent state. First office is primary. Changing primary clears the previous flag. Deleting the primary promotes another office when available. Companies with jobs cannot be hard deleted. Use ARCHIVED for retirement. There is no public deletion or status administration endpoint.

Approving an unowned company grants OWNER in the same transaction and rejects competing pending requests. Users cannot review their own claims. Verification is a separate platform action barred to current members. Administrators must evaluate evidence outside the app. Registrations are USER. Provision the first platform administrator through a trusted database operator after identity review.

Recruiters advance APPLIED to REVIEWING to SHORTLISTED to HIRED. Any nonterminal step may move to REJECTED or the candidate may withdraw. Terminal recruiter decisions are final. A candidate can reapply after withdrawal to an eligible job by reactivating the unique row. This preserves one current application per user and job, without a full event log. External links never create applications.
