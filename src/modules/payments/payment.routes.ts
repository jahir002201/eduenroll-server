import { Router } from "express";
import {
    initiatePaymentController,
    getMyPaymentsController,
    getAllPaymentsController,
    paymentSuccessController,
    paymentFailController,
    paymentCancelController,
    paymentIPNController,

} from "./payment.controller.js";
import authenticate from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/role.middleware.js";


const router = Router();

router.post(
  "/initiate",
  authenticate,
  authorize("STUDENT"),
  initiatePaymentController,
);

router.get(
  "/my-payments",
  authenticate,
  authorize("STUDENT"),
  getMyPaymentsController,
);

router.get(
  "/admin/all",
  authenticate,
  authorize("ADMIN"),
  getAllPaymentsController,
);

// SSLCommerz public callbacks
router.post("/success", paymentSuccessController);
router.post("/fail", paymentFailController);
router.post("/cancel", paymentCancelController);
router.post("/ipn", paymentIPNController);

export default router;