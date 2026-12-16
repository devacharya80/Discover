import { HttpError } from "../lib/http.js";
import prisma from "../lib/prisma.js";

import { activeJobWhere, requireMember } from "./access.js";

export const applyToJobService = async (userId: string, jobId: string) =>
  prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Job" WHERE id=${jobId} FOR UPDATE`;
    const job = await tx.job.findFirst({
      where: { id: jobId, ...activeJobWhere() },
      select: { id: true, source: true, externalLink: true },
    });
    if (!job) throw new HttpError(404, "Job not found or no longer active");
    if (job.source === "EXTERNAL")
      throw new HttpError(400, "External jobs must be applied to through the external application link");

    const existing = await tx.application.findUnique({
      where: { userId_jobId: { userId, jobId } },
    });
    if (existing && existing.status !== "WITHDRAWN")
      throw new HttpError(409, "You have already applied to this job");

    if (existing) {
      return tx.application.update({
        where: { id: existing.id, status: "WITHDRAWN" },
        data: { status: "APPLIED", appliedAt: new Date() },
        include: { job: { include: { company: true, location: true } } },
      });
    }

    return tx.application.create({
      data: { userId, jobId },
      include: { job: { include: { company: true, location: true } } },
    });
  });

export const getUserApplicationsService = async (userId: string) =>
  prisma.application.findMany({
    where: { userId },
    orderBy: { appliedAt: "desc" },
    include: {
      job: {
        include: {
          company: { select: { id: true, name: true, logoUrl: true, verificationStatus: true } },
          location: true,
        },
      },
    },
  });

export const withdrawApplicationService = async (userId: string, applicationId: string) => {
  const application = await prisma.application.findFirst({ where: { id: applicationId, userId } });
  if (!application) throw new HttpError(404, "Application not found");
  if (["REJECTED", "HIRED", "WITHDRAWN"].includes(application.status)) {
    if (application.status === "WITHDRAWN") return application;
    throw new HttpError(409, "This application cannot be withdrawn");
  }
  return prisma.application.update({
    where: { id: applicationId, userId, status: application.status },
    data: { status: "WITHDRAWN" },
  });
};

export const getCompanyApplicationsService = async (userId: string, companyId: string) => {
  const membership = await prisma.companyMember.findUnique({
    where: { userId_companyId: { userId, companyId }, company: { status: "ACTIVE" } },
    select: { role: true },
  });
  if (!membership || !["OWNER", "ADMIN", "RECRUITER"].includes(membership.role)) {
    throw new HttpError(403, "You are not authorized to view company applications");
  }

  return prisma.application.findMany({
    where: { job: { companyId } },
    orderBy: { appliedAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      job: { select: { id: true, title: true, companyId: true } },
    },
  });
};

export const updateApplicationStatusService = async (
  userId: string,
  companyId: string,
  applicationId: string,
  status: "APPLIED" | "REVIEWING" | "SHORTLISTED" | "REJECTED" | "HIRED" | "WITHDRAWN",
) =>
  prisma.$transaction(async (tx) => {
    await requireMember(tx, userId, companyId, true);
    const application = await tx.application.findFirst({
      where: { id: applicationId, job: { companyId } },
    });
    if (!application) throw new HttpError(404, "Application not found");

    const allowed: Record<string, string[]> = {
      APPLIED: ["REVIEWING", "REJECTED"],
      REVIEWING: ["SHORTLISTED", "REJECTED"],
      SHORTLISTED: ["HIRED", "REJECTED"],
    };
    if (!allowed[application.status]?.includes(status))
      throw new HttpError(409, "Invalid application transition");
    return tx.application.update({
      where: { id: applicationId, status: application.status },
      data: { status },
    });
  });
