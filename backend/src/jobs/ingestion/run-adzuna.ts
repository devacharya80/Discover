import "dotenv/config";
import { ingestAdzunaJobs } from "./adzuna.ingestion.js";

import prisma from "../../lib/prisma.js";
import { HttpError } from "../../lib/http.js";
try {
  const result = await ingestAdzunaJobs({
    country: process.env.ADZUNA_COUNTRY ?? "in",
    page: Number(process.env.ADZUNA_PAGE ?? 1),
    pages: Number(process.env.ADZUNA_PAGES ?? 1),
    what: process.env.ADZUNA_WHAT ?? "software engineer",
    where: process.env.ADZUNA_WHERE || undefined,
  });

  console.log("Adzuna ingestion result:", result);
  if (result.failed || result.failedPages) process.exitCode = 1;
} catch (err) {
  console.error(err instanceof HttpError ? err.message : "Check ingestion configuration and database");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
