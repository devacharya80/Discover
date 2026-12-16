import "dotenv/config";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;

export interface TokenPayload extends JwtPayload {
  userId: string;
  role: string;
}

export const createToken = (userId: string, role: string): string => {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: "7d" });
};

export const verifyToken = (token: string): TokenPayload => {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
  if (typeof decoded === "string" || typeof decoded.userId !== "string" || !decoded.exp)
    throw new Error("Invalid session");
  return decoded as TokenPayload;
};
