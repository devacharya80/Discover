import prisma from "../../lib/prisma.js";
import { searchAdzunaJobs } from "../providers/adzuna.provider.js";
import { parseAdzunaJob } from "../parsers/adzuna.parser.js";
import { validateExternalJob } from "../validators/external-job.validator.js";
import { checkDuplicateExternalJob } from "../deduplication/job.deduplication.js";
import { resolveExternalCompany } from "../resolution/company.resolver.js";

import { z } from "zod";
import { generateJobFingerprint } from "../deduplication/fingerprint.js";
export const ingestionSchema = z.object({
  country: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z]{2}$/)
    .default("in"),
  page: z.number().int().min(1).max(1000).default(1),
  pages: z.number().int().min(1).max(5).default(1),
  what: z.string().trim().min(2).max(100).default("software engineer"),
  where: z.string().trim().max(100).optional(),
});
const row = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  created: z.string(),
  redirect_url: z.string(),
  company: z.object({ display_name: z.string() }),
  location: z.object({ display_name: z.string(), area: z.array(z.string()).default([]) }),
  salary_min: z.number().optional(),
  salary_max: z.number().optional(),
  salary_is_predicted: z.union([z.number(), z.string()]).optional(),
  contract_type: z.string().optional(),
  contract_time: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});
export async function ingestAdzunaJobs(
  options: z.input<typeof ingestionSchema> = {},
  search = searchAdzunaJobs,
) {
  const { page, pages, country, what, where } = ingestionSchema.parse(options);
  const stats = { fetched: 0, inserted: 0, updated: 0, skipped: 0, invalid: 0, failed: 0, failedPages: 0 };
  for (let i = page; i < page + pages; i++) {
    let response;
    try {
      response = await search({ country, what, where, page: i });
    } catch (err) {
      if (i === page) throw err;
      stats.failedPages++;
      break;
    }
    stats.fetched += response.results.length;
    for (const raw of response.results) {
      const parsed = row.safeParse(raw);
      const job = parsed.success && validateExternalJob(parseAdzunaJob(parsed.data));
      if (!job) {
        stats.invalid++;
        continue;
      }
      try {
        const outcome = await prisma.$transaction(async (tx) => {
          const match = await checkDuplicateExternalJob(tx, job);
          if (match && (!["ACTIVE"].includes(match.job.status) || match.job.source !== "EXTERNAL"))
            return "skipped";
          const loc = job.location;
          const meta = {
            fingerprint: generateJobFingerprint(job),
            lastSeenAt: new Date(),
            externalLocationName: loc.name,
            externalCity: loc.city ?? null,
            externalState: loc.state ?? null,
            externalCountry: loc.country ?? country,
            externalLatitude: loc.latitude ?? null,
            externalLongitude: loc.longitude ?? null,
          };
          const data = {
            title: job.title,
            description: job.description,
            type: job.type,
            mode: job.mode ?? ("UNKNOWN" as const),
            experienceLevel: job.experienceLevel,
            skills: job.skills,
            salaryMin: job.salaryMin ?? null,
            salaryMax: job.salaryMax ?? null,
            externalLink: job.applicationUrl,
            expiresAt: new Date(Date.now() + 30 * 86400000),
          };
          if (match) {
            await tx.job.update({
              where: { id: match.jobId },
              data: { ...data, locationId: null, externalJob: { update: meta } },
            });
            return "updated";
          }
          const company = await resolveExternalCompany(tx, job);
          await tx.job.create({
            data: {
              ...data,
              companyId: company.id,
              createdAt: job.createdAt,
              source: "EXTERNAL",
              externalJob: { create: { ...meta, provider: job.source, externalId: job.externalId } },
            },
          });
          return "inserted";
        });
        stats[outcome]++;
      } catch {
        stats.failed++;
      }
    }
  }
  return stats;
}
