import { managedJobs } from "../services/job.service.js";
import type { Request, Response } from "express";
import { createJobSchema, updateJobSchema } from "../types/job.schema.js";
import { jobQuerySchema } from "../types/job.query.schema.js";
import {
  createJobService,
  getCompanyAllJobService,
  getCompanyJobService,
  getGlobalJobsService,
  getJobByIdService,
  updateCompanyJobService,
} from "../services/job.service.js";

export const createJobController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  if (typeof companyId !== "string") return res.status(400).json({ message: "Invalid company ID" });
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid job data", errors: parsed.error.flatten().fieldErrors });
  return res
    .status(201)
    .json({
      message: "Job created successfully",
      data: await createJobService(req.user.userId, companyId, parsed.data),
    });
};

export const getCompanyAllJobsController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  if (typeof companyId !== "string") return res.status(400).json({ message: "Invalid company ID" });
  const parsed = jobQuerySchema.safeParse(req.query);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid job query parameters", errors: parsed.error.flatten().fieldErrors });
  const result = await getCompanyAllJobService(companyId, parsed.data);
  return res.json({
    message: "Company jobs fetched successfully",
    data: result.jobs,
    pagination: result.pagination,
  });
};

export const getCompanyJobController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  const jobId = req.params.jobId;
  if (typeof companyId !== "string" || typeof jobId !== "string")
    return res.status(400).json({ message: "Invalid company or job ID" });
  return res.json({
    message: "Company job fetched successfully",
    data: await getCompanyJobService(companyId, jobId),
  });
};

export const getGlobalJobsController = async (req: Request, res: Response) => {
  const parsed = jobQuerySchema.safeParse(req.query);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid job query parameters", errors: parsed.error.flatten().fieldErrors });
  const result = await getGlobalJobsService(parsed.data);
  return res.json({
    message: "Jobs fetched successfully",
    data: result.jobs,
    pagination: result.pagination,
  });
};

export const getJobByIdController = async (req: Request, res: Response) => {
  const jobId = req.params.jobId;
  if (typeof jobId !== "string") return res.status(400).json({ message: "Invalid job ID" });
  return res.json({ message: "Job fetched successfully", data: await getJobByIdService(jobId) });
};

export const updateCompanyJobController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  const jobId = req.params.jobId;
  if (typeof companyId !== "string" || typeof jobId !== "string")
    return res.status(400).json({ message: "Invalid company or job ID" });
  const parsed = updateJobSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid job data", errors: parsed.error.flatten().fieldErrors });
  return res.json({
    message: "Job updated successfully",
    data: await updateCompanyJobService(req.user.userId, companyId, jobId, parsed.data),
  });
};

export async function manageJobsController(req: Request, res: Response) {
  const parsed = jobQuerySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ message: "Invalid page" });
  return res.json({
    data: await managedJobs(req.user.userId, String(req.params.companyId), parsed.data.page),
  });
}
