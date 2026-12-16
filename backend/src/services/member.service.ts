import { requireMember } from "./access.js";
import { HttpError } from "../lib/http.js";
import prisma from "../lib/prisma.js";

export const getCompanyMembersService = async (companyId: string) =>
  prisma.companyMember.findMany({
    where: { companyId, company: { status: "ACTIVE" } },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      role: true,
      createdAt: true,
      user: { select: { name: true } },
    },
  });

export const addCompanyMemberService = async (
  actorId: string,
  companyId: string,
  userEmail: string,
  role: "ADMIN" | "OWNER" | "RECRUITER",
) =>
  prisma.$transaction(async (tx) => {
    const actor = await requireMember(tx, actorId, companyId);

    const user = await tx.user.findUnique({
      where: { email: userEmail.toLowerCase().trim() },
      select: { id: true, name: true, email: true },
    });
    if (!user) throw new HttpError(404, "User not found");

    if (role !== "RECRUITER" && actor.role !== "OWNER")
      throw new HttpError(403, "Only owners may assign elevated roles");

    return tx.companyMember.create({
      data: { userId: user.id, companyId, role },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  });

export const updateCompanyMemberService = async (
  actorId: string,
  companyId: string,
  memberId: string,
  role: "ADMIN" | "OWNER" | "RECRUITER",
) =>
  prisma.$transaction(async (tx) => {
    const actor = await requireMember(tx, actorId, companyId);

    const member = await tx.companyMember.findFirst({ where: { id: memberId, companyId } });
    if (!member) throw new HttpError(404, "Member not found");
    if (actor.role !== "OWNER" && member.role !== "RECRUITER")
      throw new HttpError(403, "Only owners can change this member");
    if (role !== "RECRUITER" && actor.role !== "OWNER")
      throw new HttpError(403, "Only owners may assign elevated roles");
    if (member.role === "OWNER" && role !== "OWNER") {
      const ownerCount = await tx.companyMember.count({ where: { companyId, role: "OWNER" } });
      if (ownerCount <= 1) throw new HttpError(409, "A company must have at least one owner");
    }

    return tx.companyMember.update({ where: { id: memberId }, data: { role } });
  });

export const removeCompanyMemberService = async (actorId: string, companyId: string, memberId: string) =>
  prisma.$transaction(async (tx) => {
    const actor = await requireMember(tx, actorId, companyId);

    const member = await tx.companyMember.findFirst({ where: { id: memberId, companyId } });
    if (!member) throw new HttpError(404, "Member not found");
    if (actor.role !== "OWNER" && member.role !== "RECRUITER")
      throw new HttpError(403, "Only owners can change this member");
    if (member.role === "OWNER") {
      const ownerCount = await tx.companyMember.count({ where: { companyId, role: "OWNER" } });
      if (ownerCount <= 1) throw new HttpError(409, "A company must have at least one owner");
    }
    return tx.companyMember.delete({ where: { id: memberId } });
  });

export const getManageCompanyMembersService = async (actorId: string, companyId: string) =>
  prisma.$transaction(async (tx) => {
    await requireMember(tx, actorId, companyId);
    return tx.companyMember.findMany({
      where: { companyId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        role: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
  });
