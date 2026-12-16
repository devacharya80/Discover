import type { Request, Response } from "express";
import { getUserService, updateUserService } from "../services/user.service.js";
import { updateProfileSchema } from "../types/auth.schema.js";
import type { UserType } from "../types/user.type.js";

export const getUserController = async (req: Request, res: Response) => {
  const user: UserType = await getUserService(req.user.userId);
  return res.status(200).json({ message: "User Profile fetched successfully", data: user });
};

export const updateUserController = async (req: Request, res: Response) => {
  const validated = updateProfileSchema.safeParse(req.body);
  if (!validated.success) {
    return res.status(400).json({
      message: "Enter valid input",
      errors: validated.error.flatten().fieldErrors,
    });
  }
  const updatedUser: UserType = await updateUserService(req.user.userId, validated.data);
  return res.status(200).json({ message: "User updated successfully", data: updatedUser });
};
