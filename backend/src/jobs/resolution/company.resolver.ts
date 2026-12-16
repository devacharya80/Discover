import type { Prisma } from "../../generated/prisma/client.js";
import type { ValidatedExternalJob } from "../validators/external-job.validator.js";
import { randomUUID } from "node:crypto";
// No stable employer identifier is provided. Keep each listing isolated.
export function resolveExternalCompany(tx: Prisma.TransactionClient, job: ValidatedExternalJob) {
  return tx.company.create({
    data: {
      name: job.companyName,
      slug: "listing-" + randomUUID(),
      industry: "Not supplied",
      description: "Employer named in an Adzuna listing. Office address unconfirmed.",
      createdSource: "DISCOVERED",
    },
  });
}
