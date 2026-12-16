import { z } from "zod";

export const normalizedExternalJobSchema = z
  .object({
    externalId: z.string().trim().min(1),
    source: z.string().trim().min(1),
    title: z.string().trim().min(3, "Job title is too short"),
    description: z.string().trim().min(20, "Job description is too short"),
    companyName: z.string().trim().min(1, "Company name is required"),
    location: z.object({
      name: z.string().trim().min(1),
      city: z.string().trim().optional(),
      state: z.string().trim().optional(),
      country: z.string().trim().optional(),
      latitude: z.number().finite().optional(),
      longitude: z.number().finite().optional(),
    }),
    type: z.enum(["UNKNOWN", "FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "FREELANCE"]),
    mode: z.enum(["REMOTE", "HYBRID", "ON_SITE"]).optional(),
    experienceLevel: z.enum([
      "UNKNOWN",
      "ENTRYLEVEL",
      "JUNIOR",
      "MID_LEVEL",
      "SENIOR",
      "LEAD",
      "EXECUTIVE",
    ]),
    skills: z.array(z.string().trim().min(1)).max(20),
    salaryMin: z.number().int().nonnegative().max(2147483647).optional(),
    salaryMax: z.number().int().nonnegative().max(2147483647).optional(),
    applicationUrl: z.httpUrl().refine((v) => {
      if (!URL.canParse(v)) return false;
      const url = new URL(v);
      return (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        /(^|\.)adzuna\.(com|co\.uk|co\.in|com\.au|com\.br|co\.za|de|fr|it|nl|pl|at|ca|in|es|nz|be|ch|sg|us|co\.nz)$/.test(
          url.hostname,
        )
      );
    }),
    createdAt: z.date(),
  })
  .refine(
    (data) =>
      data.salaryMin === undefined || data.salaryMax === undefined || data.salaryMin <= data.salaryMax,
    { message: "Minimum salary cannot be greater than maximum salary", path: ["salaryMax"] },
  )
  .refine(
    (data) =>
      (data.location.latitude === undefined && data.location.longitude === undefined) ||
      (data.location.latitude !== undefined &&
        data.location.longitude !== undefined &&
        data.location.latitude >= -90 &&
        data.location.latitude <= 90 &&
        data.location.longitude >= -180 &&
        data.location.longitude <= 180),
    { message: "Coordinates must be a valid latitude/longitude pair", path: ["location"] },
  );

export type ValidatedExternalJob = z.infer<typeof normalizedExternalJobSchema>;

export const validateExternalJob = (job: unknown): ValidatedExternalJob | null => {
  const result = normalizedExternalJobSchema.safeParse(job);
  if (!result.success) {
    return null;
  }
  return result.data;
};
