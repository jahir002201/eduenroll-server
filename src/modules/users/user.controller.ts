import {
  userQuerySchema,
  updateUserRoleSchema,
  updateUserBlockSchema,
} from "./user.validation.js";

import {
  getAllUsers,
  updateUserRole,
  updateUserBlockStatus,
  getAdminDashboardStats
} from "./user.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import type{ Request, Response } from "express";
import { AppError } from "../../utils/appError.js";


function formatUser(user: any) {
  const { createdAt, updatedAt, ...rest } = user;

  return {
    ...rest,
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

export const getAllUsersController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = userQuerySchema.parse(req.query);

    const result = await getAllUsers(query);

    res.status(200).json({
      success: true,
      message: "Users fetched successfully.",
      data: {
        ...result,
        users: result.users.map(formatUser),
      },
    });
  },
);

export const updateUserRoleController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.params.id;

    if (typeof userId !== "string") {
      throw new AppError(400, "Invalid user ID.");
    }

    const { role } = updateUserRoleSchema.parse(req.body);

    const user = await updateUserRole(
      req.user!.id,
      userId,
      role,
    );

    res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: user,
    });
  },
);

export const updateUserBlockController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.params.id;

    if (typeof userId !== "string") {
      throw new AppError(400, "Invalid user ID.");
    }

    const { isBlocked } = updateUserBlockSchema.parse(req.body);

    const user = await updateUserBlockStatus(
      req.user!.id,
      userId,
      isBlocked,
    );

    res.status(200).json({
      success: true,
      message: isBlocked
        ? "User blocked successfully."
        : "User unblocked successfully.",
      data: user,
    });
  },
);

export const getAdminDashboardStatsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const stats = await getAdminDashboardStats();

    res.status(200).json({
      success: true,
      message: "Admin dashboard statistics fetched successfully.",
      data: stats,
    });
  },
);