import { lockCompany } from "./access.js";
import { HttpError } from "../lib/http.js";
import prisma from "../lib/prisma.js";

export const createClaimService = async (userId: string, companyId: string) =>
  prisma.$transaction(async (tx) => {
    await lockCompany(tx, companyId);
    if (await tx.companyMember.count({ where: { companyId, role: "OWNER" } }))
      throw new HttpError(409, "Company already has an owner");
    const membership = await tx.companyMember.findUnique({
      where: { userId_companyId: { userId, companyId } },
      select: { id: true },
    });
    if (membership) throw new HttpError(409, "You are already a member of this company");

    const pending = await tx.companyClaimRequest.findFirst({
      where: { userId, companyId, status: "PENDING" },
    });
    if (pending) return pending;

    return tx.companyClaimRequest.create({ data: { userId, companyId } });
  });

export const getUserClaimsService = async (userId: string) =>
  prisma.companyClaimRequest.findMany({
    where: { userId },
    orderBy: { requestedAt: "desc" },
    include: { company: { select: { id: true, name: true, logoUrl: true, verificationStatus: true } } },
  });

export const getCompanyClaimsService = async (userId: string, companyId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  const membership = await prisma.companyMember.findUnique({
    where: { userId_companyId: { userId, companyId }, company: { status: "ACTIVE" } },
    select: { role: true },
  });
  if (user?.role !== "ADMIN" && (!membership || !["OWNER", "ADMIN"].includes(membership.role))) {
    throw new HttpError(403, "You are not authorized to review claims");
  }
  return prisma.companyClaimRequest.findMany({
    where: { companyId },
    orderBy: { requestedAt: "asc" },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
};

export const reviewClaimService = async (
  reviewerId: string,
  claimId: string,
  status: "APPROVED" | "REJECTED",
) => {
  const reviewer = await prisma.user.findUnique({ where: { id: reviewerId }, select: { role: true } });
  if (reviewer?.role !== "ADMIN") throw new HttpError(403, "Admin access required");

  return prisma.$transaction(async (tx) => {
    const claim = await tx.companyClaimRequest.findUnique({ where: { id: claimId } });
    if (!claim) throw new HttpError(404, "Claim not found");
    if (claim.userId === reviewerId) throw new HttpError(403, "You cannot review your own claim");
    await lockCompany(tx, claim.companyId);
    if (claim.status !== "PENDING") throw new HttpError(409, "Claim has already been reviewed");

    const changed = await tx.companyClaimRequest.updateMany({
      where: { id: claimId, status: "PENDING" },
      data: { status },
    });
    if (!changed.count) throw new HttpError(409, "Already reviewed");
    if (status === "APPROVED") {
      const companyId = claim.companyId;
      if (await tx.companyMember.count({ where: { companyId, role: "OWNER" } }))
        throw new HttpError(409, "Company already owned");
      await tx.companyMember.create({ data: { userId: claim.userId, companyId, role: "OWNER" } });
      await tx.companyClaimRequest.updateMany({
        where: { companyId, status: "PENDING" },
        data: { status: "REJECTED" },
      });
    }
    return { ...claim, status };
  });
};

export const getPendingClaimsAdminService = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (user?.role !== "ADMIN") throw new HttpError(403, "Admin access required");
  return prisma.companyClaimRequest.findMany({
    where: { status: "PENDING" },
    orderBy: { requestedAt: "asc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      company: { select: { id: true, name: true, logoUrl: true, verificationStatus: true } },
    },
  });
};
