import type { Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { ingestAdzunaJobs, ingestionSchema } from "../jobs/ingestion/adzuna.ingestion.js";
export const ingestAdzunaJobsController = async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.userId }, select: { role: true } });
  if (!user || user.role !== "ADMIN") return res.status(403).json({ message: "Admin access required" });

  const parsed = ingestionSchema.safeParse(req.body ?? {});
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Invalid ingestion options", errors: parsed.error.flatten().fieldErrors });

  const result = await ingestAdzunaJobs(parsed.data);
  return res.json({ message: "Adzuna ingestion completed", data: result });
};
