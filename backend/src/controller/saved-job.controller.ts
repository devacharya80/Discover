import type { Request, Response } from "express";
import {
  getSavedJobIdsService,
  getSavedJobsService,
  saveJobService,
  unsaveJobService,
} from "../services/saved-job.service.js";

export const saveJobController = async (req: Request, res: Response) => {
  const jobId = req.params.jobId;
  if (typeof jobId !== "string") return res.status(400).json({ message: "Invalid job ID" });
  return res.status(201).json({ message: "Job saved", data: await saveJobService(req.user.userId, jobId) });
};

export const unsaveJobController = async (req: Request, res: Response) => {
  const jobId = req.params.jobId;
  if (typeof jobId !== "string") return res.status(400).json({ message: "Invalid job ID" });
  return res.json({
    message: "Job removed from saved jobs",
    data: await unsaveJobService(req.user.userId, jobId),
  });
};

export const getSavedJobsController = async (req: Request, res: Response) => {
  return res.json({
    message: "Saved jobs fetched successfully",
    data: await getSavedJobsService(req.user.userId),
  });
};

export const getSavedJobIdsController = async (req: Request, res: Response) => {
  const ids =
    typeof req.query.ids === "string" ? req.query.ids.split(",").filter(Boolean).slice(0, 100) : [];
  return res.json({
    message: "Saved job IDs fetched successfully",
    data: await getSavedJobIdsService(req.user.userId, ids),
  });
};
