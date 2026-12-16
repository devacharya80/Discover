import { HttpError } from "../lib/http.js";
import prisma from "../lib/prisma.js";

import { activeJobWhere } from "./access.js";

export const saveJobService = async (userId: string, jobId: string) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, ...activeJobWhere() },
    select: { id: true },
  });
  if (!job) throw new HttpError(404, "Job not found or no longer active");
  return prisma.savedJob.upsert({
    where: { userId_jobId: { userId, jobId } },
    create: { userId, jobId },
    update: {},
    include: { job: { include: { company: true, location: true, externalJob: true } } },
  });
};

export const unsaveJobService = async (userId: string, jobId: string) => {
  const saved = await prisma.savedJob.findUnique({ where: { userId_jobId: { userId, jobId } } });
  if (!saved) throw new HttpError(404, "Saved job not found");
  return prisma.savedJob.delete({ where: { id: saved.id } });
};

export const getSavedJobsService = async (userId: string) =>
  prisma.savedJob.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      job: {
        include: {
          company: {
            select: { id: true, name: true, logoUrl: true, status: true, verificationStatus: true },
          },
          location: true,
          externalJob: true,
        },
      },
    },
  });

export const getSavedJobIdsService = async (userId: string, jobIds: string[]) => {
  if (!jobIds.length) return [];
  const rows = await prisma.savedJob.findMany({
    where: { userId, jobId: { in: jobIds } },
    select: { jobId: true },
  });
  return rows.map((row) => row.jobId);
};
