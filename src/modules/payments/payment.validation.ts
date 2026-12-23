import { z } from "zod";

export const initiatePaymentSchema = z.object({
  enrollmentId: z.string().uuid("Invalid enrollment ID."),

  customerName: z
    .string()
    .min(2, "Customer name is required.")
    .max(100),

  customerEmail: z
    .string()
    .email("Invalid email address."),

  customerPhone: z
    .string()
    .min(8, "Invalid phone number.")
    .max(20),

  address: z
    .string()
    .min(3, "Address is required.")
    .max(200),

  city: z
    .string()
    .min(2, "City is required.")
    .max(50),

  postcode: z
    .string()
    .min(3, "Invalid postcode.")
    .max(10),
});

export const paymentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});