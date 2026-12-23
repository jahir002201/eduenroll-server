import { Router } from "express";

import {
  getAllUsersController,
  updateUserRoleController,
  updateUserBlockController,
  getAdminDashboardStatsController,
} from "./user.controller.js";

import authenticate from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/role.middleware.js";

const router = Router();

// All routes require Admin authentication
router.use(authenticate, authorize("ADMIN"));

// Get all users
router.get("/", getAllUsersController);

// Update user role
router.patch("/:id/role", updateUserRoleController);

// Block / Unblock user
router.patch("/:id/block", updateUserBlockController);

router.get("/admin/dashboard", getAdminDashboardStatsController);
export default router;