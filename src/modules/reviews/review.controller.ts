import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { AppError } from "../../utils/appError.js";
import {
  createReviewSchema,
  updateReviewSchema,
  reviewQuerySchema,
} from "./review.validation.js";
import {
  createReview,
  getCourseReviews,
  updateReview,
  deleteReview,
} from "./review.service.js";

function formatReview(review: any) {
  const {
    createdAt,
    updatedAt,
    studentId,
    courseId,
    ...rest
  } = review;

  return {
    ...rest,
    student_id: studentId,
    course_id: courseId,
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

export const createReviewController = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = createReviewSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(400, "Invalid review data.");
    }

    const review = await createReview(req.user!.id, parsed.data);

    res.status(201).json({
      success: true,
      message: "Review created successfully.",
      data: formatReview(review),
    });
  },
);

export const getCourseReviewsController = asyncHandler(
  async (req: Request, res: Response) => {
    if (typeof req.params.courseId !== "string") {
      throw new AppError(400, "Invalid course ID.");
    }

    const parsed = reviewQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      throw new AppError(400, "Invalid query parameters.");
    }

    const result = await getCourseReviews(req.params.courseId, parsed.data);

    res.status(200).json({
      success: true,
      message: "Course reviews fetched successfully.",
      data: {
        ...result,
        reviews: result.reviews.map(formatReview),
      },
    });
  },
);

export const updateReviewController = asyncHandler(
  async (req: Request, res: Response) => {
    if (typeof req.params.id !== "string") {
      throw new AppError(400, "Invalid review ID.");
    }

    const parsed = updateReviewSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(400, "Invalid review data.");
    }

    const review = await updateReview(
      req.params.id,
      req.user!.id,
      parsed.data,
    );

    res.status(200).json({
      success: true,
      message: "Review updated successfully.",
      data: formatReview(review),
    });
  },
);

export const deleteReviewController = asyncHandler(
  async (req: Request, res: Response) => {
    if (typeof req.params.id !== "string") {
      throw new AppError(400, "Invalid review ID.");
    }

    await deleteReview(req.params.id, req.user!.id);

    res.status(200).json({
      success: true,
      message: "Review deleted successfully.",
      data: null,
    });
  },
);