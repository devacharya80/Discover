import type { Request, Response } from "express";
import { registerService, loginService } from "../services/auth.service.js";
import { registerSchema, loginSchema } from "../types/auth.schema.js";
import { authCookieOptions } from "../config/coockie.config.js";

export const registerUser = async (req: Request, res: Response) => {
  const validated = registerSchema.safeParse(req.body);
  if (!validated.success) {
    return res
      .status(400)
      .json({ message: "Enter valid inputs", errors: validated.error.flatten().fieldErrors });
  }
  const { user, token } = await registerService(validated.data);
  res.cookie("token", token, authCookieOptions);
  return res.status(201).json({ message: "User Registered Successfully", data: user });
};

export const loginUser = async (req: Request, res: Response) => {
  const validated = loginSchema.safeParse(req.body);
  if (!validated.success) {
    return res
      .status(400)
      .json({ message: "Enter valid inputs", errors: validated.error.flatten().fieldErrors });
  }
  const { user, token } = await loginService(validated.data);
  res.cookie("token", token, authCookieOptions);
  return res.status(200).json({ message: "Login successful", data: user });
};

export const logoutUser = (_req: Request, res: Response) => {
  const { path, httpOnly, sameSite, secure } = authCookieOptions;
  res.clearCookie("token", { path, httpOnly, sameSite, secure });
  return res.status(200).json({ message: "Logged out successfully" });
};
