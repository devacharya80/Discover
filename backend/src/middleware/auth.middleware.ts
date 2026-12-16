import prisma from "../lib/prisma.js";
import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../lib/jwt.js";

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ message: "Authentication required" });
  try {
    req.user = verifyToken(token);
  } catch {
    return res.status(401).json({ message: "Invalid or expired session" });
  }
  const account = await prisma.user.findUnique({ where: { id: req.user.userId }, select: { role: true } });
  if (!account) return res.status(401).json({ message: "Session expired" });
  req.user.role = account.role;
  next();
};
