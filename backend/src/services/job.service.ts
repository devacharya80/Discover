import { HttpError } from "../lib/http.js";
import type { CreateJobData, UpdateJobData } from "../types/job.schema.js";
import prisma from "../lib/prisma.js";
import type { JobQueryData } from "../types/job.query.schema.js";

import { activeJobWhere, cityNames, requireMember } from "./access.js";

const publicJobInclude = {
  company: {
    select: { id: true, name: true, logoUrl: true, verificationStatus: true, industry: true },
  },
  location: true,
  externalJob: true,
};

const buildWhere = (query: JobQueryData, companyId?: string) => ({
  ...(companyId ? { companyId } : {}),
  ...(!companyId && query.companyId ? { companyId: query.companyId } : {}),
  ...activeJobWhere(),
  ...(query.type ? { type: query.type } : {}),
  ...(query.mode ? { mode: query.mode } : {}),
  ...(query.experienceLevel ? { experienceLevel: query.experienceLevel } : {}),
  AND: [
    ...(query.city
      ? [
          {
            OR: cityNames(query.city).flatMap((name) => {
              const match = { contains: name, mode: "insensitive" as const };
              return [
                { location: { city: match } },
                { externalJob: { externalLocationName: match } },
                { externalJob: { externalCity: match } },
              ];
            }),
          },
        ]
      : []),
    ...(query.search
      ? [
          {
            OR: [
              { title: { contains: query.search, mode: "insensitive" as const } },
              { description: { contains: query.search, mode: "insensitive" as const } },
              { company: { name: { contains: query.search, mode: "insensitive" as const } } },
            ],
          },
        ]
      : []),
  ],
});

export const createJobService = async (userId: string, companyId: string, jobData: CreateJobData) =>
  prisma.$transaction(async (tx) => {
    await requireMember(tx, userId, companyId, true);
    if (jobData.locationId) {
      const location = await tx.companyLocation.findFirst({
        where: { id: jobData.locationId, companyId },
        select: { id: true },
      });
      if (!location) throw new HttpError(400, "Location does not belong to this company");
    }

    const { locationId, ...fields } = jobData;
    return tx.job.create({
      data: {
        ...fields,
        salaryMin: jobData.salaryMin ?? null,
        salaryMax: jobData.salaryMax ?? null,
        company: { connect: { id: companyId } },
        ...(locationId ? { location: { connect: { id: locationId } } } : {}),
        source: "PLATFORM",
        status: jobData.status,
      },
      include: { company: true, location: true },
    });
  });

export const getCompanyAllJobService = async (companyId: string, query: JobQueryData) => {
  const company = await prisma.company.findUnique({
    where: { id: companyId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!company) throw new HttpError(404, "Company not found");

  const where = buildWhere(query, companyId);
  const skip = (query.page - 1) * query.limit;
  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      include: { location: true, externalJob: true },
      orderBy: [{ [query.sortBy]: query.sortOrder }, { id: "asc" }],
      skip,
      take: query.limit,
    }),
    prisma.job.count({ where }),
  ]);
  const totalPages = Math.ceil(total / query.limit);
  return {
    jobs,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1,
    },
  };
};

export const getCompanyJobService = async (companyId: string, jobId: string) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, companyId, ...activeJobWhere() },
    include: publicJobInclude,
  });
  if (!job) throw new HttpError(404, "Job not found");
  return job;
};

export const getGlobalJobsService = async (query: JobQueryData) => {
  const where = buildWhere(query);
  const skip = (query.page - 1) * query.limit;
  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      include: publicJobInclude,
      orderBy: [{ [query.sortBy]: query.sortOrder }, { id: "asc" }],
      skip,
      take: query.limit,
    }),
    prisma.job.count({ where }),
  ]);
  const totalPages = Math.ceil(total / query.limit);
  return {
    jobs,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1,
    },
  };
};

export const getJobByIdService = async (jobId: string) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, ...activeJobWhere() },
    include: publicJobInclude,
  });
  if (!job) throw new HttpError(404, "Job not found");
  return job;
};

export const updateCompanyJobService = async (
  userId: string,
  companyId: string,
  jobId: string,
  jobData: UpdateJobData,
) =>
  prisma.$transaction(async (tx) => {
    await requireMember(tx, userId, companyId, true);
    const job = await tx.job.findFirst({
      where: { id: jobId, companyId },
      select: { id: true, salaryMin: true, salaryMax: true, expiresAt: true, source: true },
    });
    if (!job) throw new HttpError(404, "Job not found");
    if (job.source !== "PLATFORM")
      throw new HttpError(403, "External jobs cannot be edited from the company dashboard");

    if (jobData.locationId) {
      const location = await tx.companyLocation.findFirst({
        where: { id: jobData.locationId, companyId },
        select: { id: true },
      });
      if (!location) throw new HttpError(400, "Location does not belong to this company");
    }

    if (
      jobData.status === "ACTIVE" &&
      jobData.expiresAt === undefined &&
      job.expiresAt &&
      job.expiresAt <= new Date()
    )
      throw new HttpError(409, "Update the expiration before publishing");
    const min = jobData.salaryMin !== undefined ? jobData.salaryMin : job.salaryMin;
    const max = jobData.salaryMax !== undefined ? jobData.salaryMax : job.salaryMax;
    if (min !== null && min !== undefined && max !== null && max !== undefined && min > max) {
      throw new HttpError(400, "Minimum salary cannot be greater than maximum salary");
    }

    return tx.job.update({
      where: { id: jobId },
      data: {
        ...(jobData.locationId !== undefined && { locationId: jobData.locationId }),
        ...(jobData.title !== undefined && { title: jobData.title }),
        ...(jobData.description !== undefined && { description: jobData.description }),
        ...(jobData.type !== undefined && { type: jobData.type }),
        ...(jobData.mode !== undefined && { mode: jobData.mode }),
        ...(jobData.experienceLevel !== undefined && { experienceLevel: jobData.experienceLevel }),
        ...(jobData.skills !== undefined && { skills: jobData.skills }),
        ...(jobData.salaryMin !== undefined && { salaryMin: jobData.salaryMin }),
        ...(jobData.salaryMax !== undefined && { salaryMax: jobData.salaryMax }),
        ...(jobData.expiresAt !== undefined && { expiresAt: jobData.expiresAt }),
        ...(jobData.status !== undefined && { status: jobData.status }),
      },
      include: { location: true },
    });
  });
export const managedJobs = (userId: string, companyId: string, page: number) =>
  prisma.$transaction(async (tx) => {
    await requireMember(tx, userId, companyId, true);
    return tx.job.findMany({
      where: { companyId, source: "PLATFORM" },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: { location: true },
      take: 25,
      skip: (page - 1) * 25,
    });
  });
