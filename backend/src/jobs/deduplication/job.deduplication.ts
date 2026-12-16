import type { Prisma } from "../../generated/prisma/client.js";
import type { NormalizedExternalJob } from "../../types/normalized.job.types.js";
// Fingerprints are diagnostic only. Distinct requisitions can have identical text.
export async function checkDuplicateExternalJob(tx: Prisma.TransactionClient, job: NormalizedExternalJob) {
  const provider = job.source,
    externalId = job.externalId;
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${provider + ":" + externalId},0))`;
  return tx.externalJob.findUnique({
    where: { provider_externalId: { provider, externalId } },
    include: { job: true },
  });
}
