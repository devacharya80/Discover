import healthRouter from "./routes/health.route.js";
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { HttpError } from "./lib/http.js";
import prisma from "./lib/prisma.js";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import authRouter from "./routes/auth.route.js";
import meRouter from "./routes/me.route.js";
import userRouter from "./routes/user.route.js";
import companyRouter from "./routes/company.route.js";
import jobsRouter from "./routes/jobs.route.js";
import applicationRouter from "./routes/application.route.js";
import savedJobRouter from "./routes/saved-job.route.js";
import claimRouter from "./routes/claim.route.js";
import memberRouter from "./routes/member.route.js";

const app = express();
const frontendOrigin = process.env.FRONTEND_URL ?? "http://localhost:5173";

app.disable("x-powered-by");
if (
  !/^https?:\/\//.test(frontendOrigin) ||
  new URL(frontendOrigin).origin !== frontendOrigin ||
  (process.env.NODE_ENV === "production" && !frontendOrigin.startsWith("https://"))
)
  throw new Error("Invalid FRONTEND_URL");
app.use((req, res, next) => {
  const id = randomUUID();
  res.set({
    "X-Request-ID": id,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  });
  res.on("finish", () => {
    if (res.statusCode >= 500) console.error({ id, method: req.method, status: res.statusCode });
  });
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && req.get("Origin") !== frontendOrigin)
    return res.status(403).json({ message: "Untrusted request origin" });
  next();
});
app.use(
  cors({
    origin: frontendOrigin,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "PUT", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
const attempts = new Map<string, number>();
setInterval(() => attempts.clear(), 600000).unref();
app.post(["/api/auth/login", "/api/auth/register"], (req, res, next) => {
  const key = req.ip ?? "unknown";
  const count = attempts.get(key) ?? 0;
  if (count >= 25 || (!count && attempts.size >= 50000))
    return res.status(429).json({ message: "Too many attempts. Try again in ten minutes." });
  attempts.set(key, count + 1);
  next();
});
app.use(express.json({ limit: "96kb" }));
app.get("/api/ready", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ready" });
});

app.use(cookieParser());

app.use("/api", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/auth", meRouter);
app.use("/api/user", userRouter);
app.use("/api/company", companyRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/applications", applicationRouter);
app.use("/api/saved-jobs", savedJobRouter);
app.use("/api/claims", claimRouter);
app.use("/api/members", memberRouter);

app.use((_req, res) => res.status(404).json({ message: "Route not found" }));

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  const { code, status } = (err ?? {}) as { code?: string; status?: number };
  if (code === "P2002" || code === "P2034" || code === "P2003")
    return res.status(409).json({ message: "Duplicate or conflicting change. Refresh and retry." });
  if (code === "P2025") return res.status(404).json({ message: "Record not found or changed" });
  if (status === 413) return res.status(413).json({ message: "Request too large" });
  if (status === 400 || status === 415) return res.status(status).json({ message: "Invalid request body" });
  return res.status(500).json({ message: "Internal server error" });
});
export default app;
