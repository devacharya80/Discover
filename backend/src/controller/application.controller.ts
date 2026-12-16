import type { Request, Response } from "express";
import { z } from "zod";
import {
  applyToJobService,
  getUserApplicationsService,
  withdrawApplicationService,
  getCompanyApplicationsService,
  updateApplicationStatusService,
} from "../services/application.service.js";

const statusSchema = z.object({
  status: z.enum(["APPLIED", "REVIEWING", "SHORTLISTED", "REJECTED", "HIRED", "WITHDRAWN"]),
});

export const applyToJobController = async (req: Request, res: Response) => {
  const jobId = req.params.jobId;
  if (typeof jobId !== "string") return res.status(400).json({ message: "Invalid job ID" });
  const data = await applyToJobService(req.user.userId, jobId);
  return res.status(201).json({ message: "Application submitted successfully", data });
};

export const getUserApplicationsController = async (req: Request, res: Response) => {
  return res.json({
    message: "Applications fetched successfully",
    data: await getUserApplicationsService(req.user.userId),
  });
};

export const withdrawApplicationController = async (req: Request, res: Response) => {
  const applicationId = req.params.applicationId;
  if (typeof applicationId !== "string") return res.status(400).json({ message: "Invalid application ID" });
  return res.json({
    message: "Application withdrawn",
    data: await withdrawApplicationService(req.user.userId, applicationId),
  });
};

export const getCompanyApplicationsController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  if (typeof companyId !== "string") return res.status(400).json({ message: "Invalid company ID" });
  return res.json({
    message: "Company applications fetched successfully",
    data: await getCompanyApplicationsService(req.user.userId, companyId),
  });
};

export const updateApplicationStatusController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  const applicationId = req.params.applicationId;
  if (typeof companyId !== "string" || typeof applicationId !== "string")
    return res.status(400).json({ message: "Invalid ID" });
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid application status", errors: parsed.error.flatten().fieldErrors });
  const data = await updateApplicationStatusService(
    req.user.userId,
    companyId,
    applicationId,
    parsed.data.status,
  );
  return res.json({ message: "Application status updated", data });
};
