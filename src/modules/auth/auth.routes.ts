import { Router } from "express";
import * as authController from "./auth.controller.js";
import authenticate from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();

router.post("/register", asyncHandler(authController.register));
router.post("/login", asyncHandler(authController.login));
router.post("/google", asyncHandler(authController.googleLogin));
router.post("/refresh", asyncHandler(authController.refresh));

router.post(
  "/logout",
  authenticate,
  asyncHandler(authController.logout)
);

router.get(
  "/me",
  authenticate,
  asyncHandler(authController.me)
);

export default router;
