import { z } from "zod";

export const createEnrollmentSchema = z.object({
  courseId: z.string().uuid("Invalid course ID."),
});

export const enrollmentQuerySchema = z.object({
  status: z
    .enum(["PENDING", "ACTIVE", "COMPLETED", "CANCELLED"])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});


export const enrollmentIdSchema = z.object({
  id: z.string().min(1, "Enrollment ID is required."),
});