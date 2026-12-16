import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import prisma from "../../lib/prisma.js";
import { z } from "zod";
// Approximate search areas only. Never substitute a city centre for missing coordinates.
const areas: [string, number, number, number][] = [
  ["Hyderabad", 17.405, 78.46, 35],
  ["Chennai", 13.06, 80.22, 35],
  ["Kochi", 9.98, 76.3, 24],
  ["Coimbatore", 11.02, 76.96, 24],
  ["Thiruvananthapuram", 8.53, 76.94, 23],
  ["Mysuru", 12.3, 76.65, 20],
  ["Visakhapatnam", 17.73, 83.3, 25],
  ["Vijayawada", 16.51, 80.64, 20],
  ["Puducherry", 11.93, 79.81, 14],
  ["Mangaluru", 12.88, 74.86, 20],
  ["Madurai", 9.92, 78.12, 18],
  ["Tiruchirappalli", 10.81, 78.69, 16],
  ["Kozhikode", 11.26, 75.78, 18],
  ["Warangal", 17.98, 79.59, 18],
  ["Tirupati", 13.63, 79.42, 17],
  ["Hubballi", 15.36, 75.12, 16],
  ["Salem", 11.66, 78.15, 17],
  ["Thrissur", 10.53, 76.21, 16],
  ["Guntur", 16.31, 80.44, 14],
  ["Belagavi", 15.85, 74.5, 15],
  ["Bengaluru", 12.97, 77.59, 32],
];
const point = z.object({ lat: z.number().min(8).max(20), lon: z.number().min(74).max(85) });
const element = z.object({
  type: z.enum(["node", "way", "relation"]),
  id: z.number().int().positive(),
  tags: z.record(z.string(), z.string()),
});
const db = new URL(process.env.DATABASE_URL ?? "");
if (!["localhost", "127.0.0.1", "postgres"].includes(db.hostname) || process.env.NODE_ENV === "production")
  throw Error("Use a local database");
const industries: Record<string, string> = {
  it: "Information technology",
  software: "Software",
  company: "Business office",
  financial: "Financial services",
  engineering: "Engineering",
  consulting: "Consulting",
};
const seen = new Set<string>();
let inserted = 0;
try {
  for (const file of process.argv.slice(2)) {
    const json = JSON.parse(await readFile(file, "utf8"));
    const data: unknown[] = json.elements ?? json;
    const records = [];
    for (const raw of data) {
      const feature = element.safeParse(raw);
      if (!feature.success) continue;
      const { tags: t, id, type } = feature.data;
      const p = point.safeParse(type === "node" ? raw : (raw as { center: unknown }).center);
      const name = t.name?.trim(),
        industry = industries[t.office ?? ""];
      if (!p.success || !name || !industry || name.length > 200) continue;
      const { lat, lon } = p.data;
      const area = areas.find(([, y, x, r]) => Math.hypot((lat - y) * 111, (lon - x) * 108) <= r);
      if (
        !area &&
        !(
          t["addr:state"] &&
          ["Andhra Pradesh", "Telangana", "Kerala", "Karnataka", "Tamil Nadu", "Puducherry"].includes(
            t["addr:state"],
          )
        )
      )
        continue;
      const slug = "osm--" + type + "-" + id;
      if (seen.has(slug)) continue;
      seen.add(slug);
      const companyId = randomUUID();
      const link = t.website || t["contact:website"];
      const website =
        link &&
        URL.canParse(link) &&
        new URL(link).protocol === "https:" &&
        !new URL(link).username &&
        !new URL(link).password
          ? link
          : null;
      const address = [t["addr:housenumber"], t["addr:street"], t["addr:suburb"]]
        .filter(Boolean)
        .join(", ");
      const city = t["addr:city"] || (area ? area[0] + " area" : "");
      records.push({
        company: {
          id: companyId,
          slug,
          name,
          industry,
          website,
          description:
            "Office mapped by OpenStreetMap contributors. Location and business details may change. Hiring status unknown.",
          createdSource: "DISCOVERED" as const,
        },
        office: {
          companyId,
          name: type === "node" ? "Mapped office" : "Office building (approximate centre)",
          city,
          address: address || "Street not supplied",
          state: t["addr:state"] || "",
          country: "India",
          latitude: lat,
          longitude: lon,
          pincode: t["addr:postcode"] || "",
          isPrimary: true,
        },
      });
    }
    for (let i = 0; i < records.length; i += 200) {
      const batch = records.slice(i, i + 200);
      inserted += await prisma.$transaction(async (tx) => {
        const rows = await tx.company.createManyAndReturn({
          data: batch.map((r) => r.company),
          skipDuplicates: true,
          select: { id: true },
        });
        const ids = new Set(rows.map((r) => r.id));
        if (ids.size)
          await tx.companyLocation.createMany({
            data: batch.filter((r) => ids.has(r.company.id)).map((r) => r.office),
          });
        return ids.size;
      });
    }
  }
  console.log({ eligible: seen.size, inserted });
} finally {
  await prisma.$disconnect();
}
