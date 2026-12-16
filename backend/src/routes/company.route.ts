import { research } from "../services/research.js";
import express from "express";
const companyRouter = express.Router();
import {
  verificationController,
  createCompanyController,
  getCompanyController,
  getAllCompanyController,
  updateCompanyController,
  createCompanyLocationController,
  getCompanyLocationController,
  updateCompanyLocationController,
  deleteCompanyLocationController,
} from "../controller/company.controller.js";
import {
  manageJobsController,
  createJobController,
  getCompanyAllJobsController,
  getCompanyJobController,
  updateCompanyJobController,
} from "../controller/job.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

companyRouter.post("/", authenticate, createCompanyController);
companyRouter.get("/:id", getCompanyController);
companyRouter.get("/", getAllCompanyController);
companyRouter.patch("/:id", authenticate, updateCompanyController);

companyRouter.post("/:companyId/locations", authenticate, createCompanyLocationController);
companyRouter.get("/:companyId/locations", getCompanyLocationController);
companyRouter.patch("/:companyId/locations/:locationId", authenticate, updateCompanyLocationController);
companyRouter.delete("/:companyId/locations/:locationId", authenticate, deleteCompanyLocationController);

companyRouter.post("/:companyId/jobs", authenticate, createJobController);
companyRouter.get("/:companyId/jobs", getCompanyAllJobsController);
companyRouter.get("/:companyId/job/:jobId", getCompanyJobController);
companyRouter.patch("/:companyId/job/:jobId", authenticate, updateCompanyJobController);

companyRouter.patch("/:id/verification", authenticate, verificationController);
companyRouter.get("/:companyId/manage/jobs", authenticate, manageJobsController);
companyRouter.post("/:id/research", authenticate, async (req, res) => {
  if (!["company", "people"].includes(req.body?.topic))
    return res.status(400).json({ message: "Choose company or people" });
  return res.json({
    data: await research(req.user.userId, String(req.params.id), req.body.topic === "people"),
  });
});
export default companyRouter;
