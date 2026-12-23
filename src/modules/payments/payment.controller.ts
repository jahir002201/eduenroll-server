import type { Request, Response } from "express";
import { initiatePaymentSchema } from "./payment.validation.js";
import { initiatePayment } from "./payment.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { paymentQuerySchema } from "./payment.validation.js";
import { getMyPayments, getAllPayments, validateAndCompletePayment, markPaymentAsFailed } from "./payment.service.js";

function formatPayment(payment: any) {
  const {
    createdAt,
    updatedAt,
    enrollment,
    ...rest
  } = payment;

  return {
    ...rest,
    created_at: createdAt,
    updated_at: updatedAt,

    ...(enrollment
      ? {
          enrollment: {
            ...enrollment,
            enrolled_at: enrollment.enrolledAt,
            created_at: enrollment.createdAt,
            updated_at: enrollment.updatedAt,

            ...(enrollment.course
              ? {
                  course: {
                    ...enrollment.course,
                    created_at: enrollment.course.createdAt,
                    updated_at: enrollment.course.updatedAt,
                  },
                }
              : {}),
          },
        }
      : {}),
  };
}

export const initiatePaymentController = asyncHandler(
  async (req: Request, res: Response) => {
    const validatedData = initiatePaymentSchema.parse(req.body);

    const result = await initiatePayment(
      req.user!.id,
      validatedData,
    );

    res.status(201).json({
      success: true,
      message: "Payment session created successfully.",
      data: {
        payment: formatPayment(result.payment),
        gateway_url: result.gatewayUrl,
      },
    });
  },
);

export const getMyPaymentsController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = paymentQuerySchema.parse(req.query);

    const result = await getMyPayments(req.user!.id, query);

    res.status(200).json({
      success: true,
      message: "Payment history fetched successfully.",
      data: {
        ...result,
        payments: result.payments.map(formatPayment),
      },
    });
  },
);

export const getAllPaymentsController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = paymentQuerySchema.parse(req.query);

    const result = await getAllPayments(query);

    res.status(200).json({
      success: true,
      message: "All payments fetched successfully.",
      data: {
        ...result,
        payments: result.payments.map(formatPayment),
      },
    });
  },
);

export const paymentSuccessController = asyncHandler(
  async (req: Request, res: Response) => {
    const { tran_id, val_id } = req.body;

    if (
      typeof tran_id !== "string" ||
      typeof val_id !== "string"
    ) {
      res.redirect(
        `${process.env.CLIENT_URL}/payment/failed`,
      );
      return;
    }

    await validateAndCompletePayment(tran_id, val_id);

    res.redirect(
      `${process.env.CLIENT_URL}/payment/success?transactionId=${encodeURIComponent(tran_id)}`,
    );
  },
);

export const paymentIPNController = asyncHandler(
  async (req: Request, res: Response) => {
    const { tran_id, val_id } = req.body;

    if (
      typeof tran_id !== "string" ||
      typeof val_id !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid IPN payload.",
      });
      return;
    }

    await validateAndCompletePayment(tran_id, val_id);

    res.status(200).json({
      success: true,
      message: "Payment IPN verified successfully.",
    });
  },
);

export const paymentFailController = asyncHandler(
  async (_req: Request, res: Response) => {
    res.redirect(
      `${process.env.CLIENT_URL}/payment/failed`,
    );
  },
);

export const paymentCancelController = asyncHandler(
  async (_req: Request, res: Response) => {
    res.redirect(
      `${process.env.CLIENT_URL}/payment/cancelled`,
    );
  },
);