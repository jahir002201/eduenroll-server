import { Router } from "express";
import * as categoryController from "./category.controller.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import authenticate  from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/role.middleware.js";

const router = Router();

// Public routes
router.get("/", asyncHandler(categoryController.getCategories));
router.get("/:id", asyncHandler(categoryController.getCategoryById));

// Admin-only routes
router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  asyncHandler(categoryController.createCategory),
);

router.patch(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  asyncHandler(categoryController.updateCategory),
);

router.delete(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  asyncHandler(categoryController.deleteCategory),
);

export default router;
