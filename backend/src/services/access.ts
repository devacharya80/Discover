import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/http.js";

export const activeJobWhere = () => ({
  status: "ACTIVE" as const,
  company: { status: "ACTIVE" as const },
  OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
});

// Lock before reading dependent rows. Every ownership and location writer uses the same order.
export async function lockCompany(tx: Prisma.TransactionClient, companyId: string) {
  const rows = await tx.$queryRaw<
    { id: string }[]
  >`SELECT id FROM "Company" WHERE id=${companyId} AND status='ACTIVE' FOR UPDATE`;
  if (!rows.length) throw new HttpError(404, "Active company not found");
}
export async function requireMember(
  tx: Prisma.TransactionClient,
  userId: string,
  companyId: string,
  recruiting = false,
) {
  await lockCompany(tx, companyId);
  const actor = await tx.companyMember.findUnique({ where: { userId_companyId: { userId, companyId } } });
  if (
    !actor ||
    !(actor.role === "OWNER" || actor.role === "ADMIN" || (recruiting && actor.role === "RECRUITER"))
  )
    throw new HttpError(403, "Company permission required");
  return actor;
}

export function cityNames(city: string) {
  for (const names of [
    ["Mysore", "Mysuru"],
    ["Cochin", "Kochi"],
    ["Trivandrum", "Thiruvananthapuram"],
    ["Pondicherry", "Puducherry"],
    ["Mangalore", "Mangaluru"],
    ["Vizag", "Visakhapatnam"],
  ])
    if (names.some((n) => n.toLowerCase() === city.toLowerCase())) return names;
  return /^(bengaluru|bangalore)$/i.test(city.trim()) ? ["Bengaluru", "Bangalore"] : [city];
}
