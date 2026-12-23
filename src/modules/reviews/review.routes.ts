import { Router } from "express";
import {
  createReviewController,
  getCourseReviewsController,
  updateReviewController,
  deleteReviewController,
} from "./review.controller.js";
import authenticate from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/role.middleware.js";

const router = Router();

router.get("/course/:courseId", getCourseReviewsController);

router.post(
  "/",
  authenticate,
  authorize("STUDENT"),
  createReviewController,
);

router.patch(
  "/:id",
  authenticate,
  authorize("STUDENT"),
  updateReviewController,
);

router.delete(
  "/:id",
  authenticate,
  authorize("STUDENT"),
  deleteReviewController,
);

export default router;