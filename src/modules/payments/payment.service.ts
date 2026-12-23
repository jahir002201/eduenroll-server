import { randomUUID } from "node:crypto";
import {
  PaymentGateway,
  PaymentStatus,
  EnrollmentStatus,
} from "@prisma/client";

import prisma from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";

type InitiatePaymentData = {
  enrollmentId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  postcode: string;
};

type SSLCommerzSessionResponse = {
  status?: string;
  failedreason?: string;
  sessionkey?: string;
  GatewayPageURL?: string;
};

export async function initiatePayment(
  userId: string,
  data: InitiatePaymentData,
) {
  const enrollment = await prisma.enrollment.findFirst({
    where: {
      id: data.enrollmentId,
      studentId: userId,
      status: EnrollmentStatus.PENDING,
    },
    include: {
      course: true,
    },
  });

  if (!enrollment) {
    throw new AppError(
      404,
      "Pending enrollment not found.",
    );
  }

  const successfulPayment = await prisma.payment.findFirst({
    where: {
      enrollmentId: enrollment.id,
      status: PaymentStatus.SUCCESS,
    },
  });

  const pendingPayment = await prisma.payment.findFirst({
  where: {
    enrollmentId: enrollment.id,
    status: PaymentStatus.PENDING,
  },
});

if (pendingPayment) {
  throw new AppError(
    409,
    "A payment session is already pending for this enrollment.",
  );
}

  if (successfulPayment) {
    throw new AppError(
      409,
      "This enrollment has already been paid.",
    );
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  const baseUrl = process.env.SSLCOMMERZ_BASE_URL;
  const serverUrl = process.env.SERVER_URL;

  if (!storeId || !storePassword || !baseUrl || !serverUrl) {
    throw new AppError(
      500,
      "SSLCommerz configuration is incomplete.",
    );
  }

  const transactionId = `EDU-${randomUUID().replaceAll("-", "").slice(0, 26)}`;

  const payment = await prisma.payment.create({
    data: {
      amount: enrollment.course.price,
      currency: "BDT",
      status: PaymentStatus.PENDING,
      gateway: PaymentGateway.SSLCOMMERZ,
      transactionId,
      userId,
      enrollmentId: enrollment.id,
    },
  });

  try {
    const payload = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePassword,
      total_amount: Number(enrollment.course.price).toFixed(2),
      currency: "BDT",
      tran_id: transactionId,

      success_url: `${serverUrl}/api/v1/payments/success`,
      fail_url: `${serverUrl}/api/v1/payments/fail`,
      cancel_url: `${serverUrl}/api/v1/payments/cancel`,
      ipn_url: `${serverUrl}/api/v1/payments/ipn`,

      cus_name: data.customerName,
      cus_email: data.customerEmail,
      cus_phone: data.customerPhone,
      cus_add1: data.address,
      cus_city: data.city,
      cus_postcode: data.postcode,
      cus_country: "Bangladesh",

      shipping_method: "NO",
      product_name: enrollment.course.title,
      product_category: "Online Course",
      product_profile: "non-physical-goods",
    });

    const response = await fetch(
      `${baseUrl}/gwprocess/v4/api.php`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: payload,
      },
    );

    if (!response.ok) {
      throw new Error("SSLCommerz API request failed.");
    }

    const result =
      (await response.json()) as SSLCommerzSessionResponse;

    if (
      result.status !== "SUCCESS" ||
      !result.GatewayPageURL
    ) {
      throw new Error(
        result.failedreason || "Unable to initiate payment.",
      );
    }

    return {
      payment,
      gatewayUrl: result.GatewayPageURL,
    };
  } catch (error) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.FAILED,
      },
    });

    throw new AppError(
      502,
      error instanceof Error
        ? error.message
        : "Payment initiation failed.",
    );
  }
}


type SSLCommerzValidationResponse = {
  status?: string;
  tran_id?: string;
  val_id?: string;
  amount?: string;
  currency?: string;
  bank_tran_id?: string;
  risk_level?: string;
};

export async function validateAndCompletePayment(
  transactionId: string,
  valId: string,
) {
  const payment = await prisma.payment.findUnique({
    where: { transactionId },
    include: {
      enrollment: true,
    },
  });

  if (!payment) {
    throw new AppError(404, "Payment not found.");
  }

  // Prevent duplicate payment processing
  if (payment.status === PaymentStatus.SUCCESS) {
    return payment;
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  const baseUrl = process.env.SSLCOMMERZ_BASE_URL;

  if (!storeId || !storePassword || !baseUrl) {
    throw new AppError(
      500,
      "SSLCommerz configuration is incomplete.",
    );
  }

  const params = new URLSearchParams({
    val_id: valId,
    store_id: storeId,
    store_passwd: storePassword,
    v: "1",
    format: "json",
  });

  const validationUrl =
    `${baseUrl}/validator/api/validationserverAPI.php?${params.toString()}`;

  const response = await fetch(validationUrl);

  if (!response.ok) {
    throw new AppError(
      502,
      "SSLCommerz validation request failed.",
    );
  }

  const result =
    (await response.json()) as SSLCommerzValidationResponse;

  // Verify transaction identity
    if (
        !["VALID", "VALIDATED"].includes(result.status ?? "") ||
        result.tran_id !== payment.transactionId ||
        result.val_id !== valId
    ) {
        throw new AppError(
            400,
            "Payment validation failed.",
        );
    }

  // Verify amount and currency
    const validatedAmount = Number(result.amount);
    const expectedAmount = Number(payment.amount);

    if (
        !Number.isFinite(validatedAmount) ||
        Math.round(validatedAmount * 100) !==
            Math.round(expectedAmount * 100) ||
        result.currency !== payment.currency
    ) {
        throw new AppError(
            400,
            "Payment amount or currency mismatch.",
        );
    }

  // High-risk transactions must not be activated automatically
  if (result.risk_level === "1") {
    throw new AppError(
      409,
      "Payment requires manual risk verification.",
    );
  }

  // Update payment and enrollment atomically
return prisma.$transaction(async (tx) => {
  const updated = await tx.payment.updateMany({
    where: {
      id: payment.id,
      status: PaymentStatus.PENDING,
    },
    data: {
      status: PaymentStatus.SUCCESS,
      ...(result.bank_tran_id
        ? { gatewayTransactionId: result.bank_tran_id }
        : {}),
    },
  });

  if (updated.count === 0) {
    const existingPayment = await tx.payment.findUnique({
      where: { id: payment.id },
    });

    if (existingPayment?.status === PaymentStatus.SUCCESS) {
      return existingPayment;
    }

    throw new AppError(
      409,
      "Payment is no longer pending.",
    );
  }

  await tx.enrollment.update({
    where: { id: payment.enrollmentId },
    data: {
      status: EnrollmentStatus.ACTIVE,
    },
  });

  return tx.payment.findUniqueOrThrow({
    where: { id: payment.id },
  });
});
}

export async function getMyPayments(
  userId: string,
  query: {
    page: number;
    limit: number;
  },
) {
  const { page, limit } = query;
  const skip = (page - 1) * limit;

  const [payments, total] = await prisma.$transaction([
    prisma.payment.findMany({
      where: { userId },
      include: {
        enrollment: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                slug: true,
                thumbnail: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.payment.count({
      where: { userId },
    }),
  ]);

  return {
    payments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getAllPayments(query: {
  page: number;
  limit: number;
}) {
  const { page, limit } = query;
  const skip = (page - 1) * limit;

  const [payments, total] = await prisma.$transaction([
    prisma.payment.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        enrollment: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.payment.count(),
  ]);

  return {
    payments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function markPaymentAsFailed(
  transactionId: string,
) {
  const payment = await prisma.payment.findUnique({
    where: { transactionId },
  });

  if (!payment) {
    throw new AppError(404, "Payment not found.");
  }

  // Never overwrite a successful payment.
  if (payment.status === PaymentStatus.SUCCESS) {
    return payment;
  }

  return prisma.payment.update({
    where: { transactionId },
    data: {
      status: PaymentStatus.FAILED,
    },
  });
}