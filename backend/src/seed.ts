import prisma from "./lib/prisma.js";
import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
const url = new URL(process.env.DATABASE_URL ?? "");
if (
  !["localhost", "127.0.0.1"].includes(url.hostname) ||
  !["/discover_demo", "/discover_test"].includes(url.pathname) ||
  process.env.NODE_ENV === "production"
)
  throw Error("Only local discover_demo or discover_test is supported");
const password = process.env.DEMO_PASSWORD;
if (password && (password.length < 16 || Buffer.byteLength(password) > 72))
  throw Error("Use 16-72 bytes for the optional demo password");
const hash = password ? await bcrypt.hash(password, 12) : null;
try {
  await prisma.$transaction(async (tx) => {
    if (await tx.company.findUnique({ where: { slug: "demo-orchid-01" } })) return;
    const people = [];
    for (const name of ["Owner", "Recruiter", "Candidate", "Admin", "Manager"]) {
      people.push(
        await tx.user.create({
          data: {
            name: "Demo " + name,
            email: name.toLowerCase() + "@discover.invalid",
            password: hash,
            role: name === "Admin" ? "ADMIN" : "USER",
          },
        }),
      );
    }
    for (const [i, name] of ["Orchid", "Sandpiper", "Juniper"].entries()) {
      const company = await tx.company.create({
        data: {
          name: "Demo " + name,
          slug: i === 0 ? "demo-orchid-01" : "demo-" + name.toLowerCase(),
          description: "Fictional demo company. No real opportunities.",
          industry: "Demo technology",
          createdSource: "ADMIN_CREATED",
        },
      });
      const companyId = company.id;
      if (i === 0) {
        for (const [index, role] of [
          [0, "OWNER"],
          [1, "RECRUITER"],
          [4, "ADMIN"],
        ] as const)
          await tx.companyMember.create({ data: { userId: people[index]!.id, companyId, role } });
      }
      const location = await tx.companyLocation.create({
        data: {
          companyId,
          name: "Demo office",
          address: "Fictional demo location",
          city: "Bengaluru",
          state: "Karnataka",
          latitude: 12.97 + i * 0.021,
          longitude: 77.59 + i * 0.025,
          pincode: "560001",
          isPrimary: true,
        },
      });
      if (i === 0)
        await tx.companyLocation.create({
          data: {
            companyId,
            name: "Demo branch",
            address: "Fictional branch",
            city: "Chennai",
            state: "Tamil Nadu",
            latitude: 13.08,
            longitude: 80.27,
            pincode: "600001",
            isPrimary: false,
          },
        });
      const fields = {
        companyId,
        description: "Fictional demonstration only. No actual vacancy.",
        skills: ["React"],
        source: "PLATFORM" as const,
        locationId: location.id,
      };
      if (i === 0) {
        for (const status of ["REVIEWING", "SHORTLISTED"] as const)
          await tx.job.create({
            data: {
              ...fields,
              title: "Demo engineer " + status,
              applications: { create: { userId: people[2]!.id, status } },
            },
          });
        await tx.job.create({ data: { ...fields, title: "Demo expired", expiresAt: new Date(0) } });
        await tx.job.create({
          data: { ...fields, title: "Demo map internship", type: "INTERNSHIP", mode: "ON_SITE" },
        });
      }
      if (i === 1)
        await tx.job.create({
          data: {
            ...fields,
            title: "Demo external role",
            source: "EXTERNAL",
            externalLink: "https://example.org/",
            externalJob: {
              create: { provider: "DEMO", externalId: randomUUID(), externalLocationName: "Bengaluru" },
            },
          },
        });
    }
  });
  console.log("Demo data available. Existing demo sets are left untouched.");
} finally {
  await prisma.$disconnect();
}
