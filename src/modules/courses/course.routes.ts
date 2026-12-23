import { Router } from "express";
import * as courseController from "./course.controller.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import authenticate from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { adminGetAllCourses, updatePublishStatus } from "./course.controller.js";

const router = Router();

// Instructor routes
router.get(
  "/instructor/my-courses",
  authenticate,
  authorize("INSTRUCTOR"),
  asyncHandler(courseController.getInstructorCourses),
);

router.patch(
  "/:id/publish",
  authenticate,
  authorize("INSTRUCTOR"),
  updatePublishStatus,
);

router.post(
  "/",
  authenticate,
  authorize("INSTRUCTOR"),
  asyncHandler(courseController.createCourse),
);

router.patch(
  "/:id",
  authenticate,
  authorize("INSTRUCTOR"),
  asyncHandler(courseController.updateCourse),
);

router.delete(
  "/:id",
  authenticate,
  authorize("INSTRUCTOR"),
  asyncHandler(courseController.deleteCourse),
);

router.get(
  "/admin/all",
  authenticate,
  authorize("ADMIN"),
  adminGetAllCourses,
);

// Public routes
router.get("/", asyncHandler(courseController.getCourses));
router.get("/:slug", asyncHandler(courseController.getCourseBySlug));

export default router;
