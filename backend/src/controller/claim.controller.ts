import type { Request, Response } from "express";
import { z } from "zod";
import {
  createClaimService,
  getCompanyClaimsService,
  getPendingClaimsAdminService,
  getUserClaimsService,
  reviewClaimService,
} from "../services/claim.service.js";

const reviewSchema = z.object({ status: z.enum(["APPROVED", "REJECTED"]) });

export const getPendingClaimsAdminController = async (req: Request, res: Response) => {
  return res.json({
    message: "Pending claims fetched successfully",
    data: await getPendingClaimsAdminService(req.user.userId),
  });
};

export const createClaimController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  if (typeof companyId !== "string") return res.status(400).json({ message: "Invalid company ID" });
  const data = await createClaimService(req.user.userId, companyId);
  return res.status(201).json({ message: "Claim request submitted", data });
};

export const getUserClaimsController = async (req: Request, res: Response) => {
  return res.json({
    message: "Claims fetched successfully",
    data: await getUserClaimsService(req.user.userId),
  });
};

export const getCompanyClaimsController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  if (typeof companyId !== "string") return res.status(400).json({ message: "Invalid company ID" });
  return res.json({
    message: "Claims fetched successfully",
    data: await getCompanyClaimsService(req.user.userId, companyId),
  });
};

export const reviewClaimController = async (req: Request, res: Response) => {
  const claimId = req.params.claimId;
  if (typeof claimId !== "string") return res.status(400).json({ message: "Invalid claim ID" });
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid review status" });
  const data = await reviewClaimService(req.user.userId, claimId, parsed.data.status);
  return res.json({ message: "Claim reviewed", data });
};
