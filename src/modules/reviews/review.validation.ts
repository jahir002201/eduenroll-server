import { z } from "zod";

export const createReviewSchema = z.object({
  courseId: z.string().uuid("Invalid course ID."),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

export const updateReviewSchema = z
  .object({
    rating: z.coerce.number().int().min(1).max(5).optional(),
    comment: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) => data.rating !== undefined || data.comment !== undefined,
    "At least one field is required.",
  );

export const reviewQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});