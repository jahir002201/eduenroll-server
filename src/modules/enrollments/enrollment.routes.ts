import { Router } from "express";
import {
  studentCreateEnrollment,
  studentGetMyEnrollments,
  instructorGetEnrollments,
  adminGetAllEnrollments,
  instructorCompleteEnrollment,
} from "./enrollment.controller.js";
import authenticate from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/role.middleware.js";

const router = Router();

// Student routes
router.post(
  "/",
  authenticate,
  authorize("STUDENT"),
  studentCreateEnrollment,
);

router.get(
  "/my-enrollments",
  authenticate,
  authorize("STUDENT"),
  studentGetMyEnrollments,
);

// Instructor routes
router.get(
  "/instructor",
  authenticate,
  authorize("INSTRUCTOR"),
  instructorGetEnrollments,
);

// Admin routes
router.get(
  "/admin/all",
  authenticate,
  authorize("ADMIN"),
  adminGetAllEnrollments,
);

router.patch(
  "/:id/complete",
  authenticate,
  authorize("INSTRUCTOR"),
  instructorCompleteEnrollment,
);

export default router;