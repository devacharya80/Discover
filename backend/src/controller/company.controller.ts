import { z } from "zod";
import { verifyCompany } from "../services/company.service.js";
import type { Request, Response } from "express";
import {
  createCompanyService,
  getCompanyService,
  getAllCompaniesService,
  updateCompanyService,
  createCompanyLocationService,
  getCompanyLocationService,
  updateCompanyLocationservice,
  deleteCompanyLocationService,
} from "../services/company.service.js";
import {
  createCompanySchema,
  updateCompanySchema,
  createCompanyLocationSchema,
  updateCompanyLocationSchema,
} from "../types/company.schema.js";

export const createCompanyController = async (req: Request, res: Response) => {
  const parsed = createCompanySchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid company data", errors: parsed.error.flatten().fieldErrors });
  return res.status(201).json({
    message: "Company created successfully",
    data: await createCompanyService(req.user.userId, parsed.data),
  });
};

export const getCompanyController = async (req: Request, res: Response) => {
  const id = req.params.id;
  if (typeof id !== "string") return res.status(400).json({ message: "Invalid company ID" });
  return res.json({ message: "Company fetched successfully", data: await getCompanyService(id) });
};

export const getAllCompanyController = async (req: Request, res: Response) => {
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .safeParse(req.query.page ?? 1);
  if (!page.success) return res.status(400).json({ message: "Invalid page" });
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : undefined;
  const city = typeof req.query.city === "string" ? req.query.city.trim().slice(0, 80) : undefined;
  const industry =
    typeof req.query.industry === "string" ? req.query.industry.trim().slice(0, 80) : undefined;
  return res.json({
    message: "Companies fetched successfully",
    data: await getAllCompaniesService({ search, city, industry, page: page.data }),
  });
};

export const updateCompanyController = async (req: Request, res: Response) => {
  const id = req.params.id;
  if (typeof id !== "string") return res.status(400).json({ message: "Invalid company ID" });
  const parsed = updateCompanySchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid company data", errors: parsed.error.flatten().fieldErrors });
  return res.json({
    message: "Company updated successfully",
    data: await updateCompanyService(req.user.userId, id, parsed.data),
  });
};

export const createCompanyLocationController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  if (typeof companyId !== "string") return res.status(400).json({ message: "Invalid company ID" });
  const parsed = createCompanyLocationSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid location", errors: parsed.error.flatten().fieldErrors });
  return res.status(201).json({
    message: "Company location created successfully",
    data: await createCompanyLocationService(req.user.userId, companyId, parsed.data),
  });
};

export const getCompanyLocationController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  if (typeof companyId !== "string") return res.status(400).json({ message: "Invalid company ID" });
  return res.json({
    message: "Company locations fetched successfully",
    data: await getCompanyLocationService(companyId),
  });
};

export const updateCompanyLocationController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  const locationId = req.params.locationId;
  if (typeof companyId !== "string" || typeof locationId !== "string")
    return res.status(400).json({ message: "Invalid ID" });
  const parsed = updateCompanyLocationSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid location", errors: parsed.error.flatten().fieldErrors });
  return res.json({
    message: "Location updated successfully",
    data: await updateCompanyLocationservice(req.user.userId, companyId, locationId, parsed.data),
  });
};

export const deleteCompanyLocationController = async (req: Request, res: Response) => {
  const companyId = req.params.companyId;
  const locationId = req.params.locationId;
  if (typeof companyId !== "string" || typeof locationId !== "string")
    return res.status(400).json({ message: "Invalid ID" });
  return res.json({
    message: "Company location deleted successfully",
    data: await deleteCompanyLocationService(req.user.userId, companyId, locationId),
  });
};

export async function verificationController(req: Request, res: Response) {
  const parsed = z
    .object({ verificationStatus: z.enum(["VERIFIED", "PENDING", "REJECTED"]) })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid verification status" });
  return res.json({
    data: await verifyCompany(req.user.userId, String(req.params.id), parsed.data.verificationStatus),
  });
}
