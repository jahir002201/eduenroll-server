import prisma from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";

type CreateReviewInput = {
  courseId: string;
  rating: number;
  comment?: string | undefined;
};

type UpdateReviewInput = {
  rating?: number | undefined;
  comment?: string | undefined;
};

type ReviewQuery = {
  page: number;
  limit: number;
};

export async function createReview(
  studentId: string,
  data: CreateReviewInput,
) {
  const course = await prisma.course.findFirst({
    where: { id: data.courseId, isPublished: true },
  });

  if (!course) {
    throw new AppError(404, "Course not found.");
  }

  const enrollment = await prisma.enrollment.findFirst({
    where: {
      studentId,
      courseId: data.courseId,
      status: { in: ["ACTIVE", "COMPLETED"] },
    },
  });

  if (!enrollment) {
    throw new AppError(403, "You must be enrolled to review this course.");
  }

  const existingReview = await prisma.review.findUnique({
    where: {
      studentId_courseId: {
        studentId,
        courseId: data.courseId,
      },
    },
  });

  if (existingReview) {
    throw new AppError(409, "You have already reviewed this course.");
  }

  return prisma.review.create({
    data: {
      studentId,
      courseId: data.courseId,
      rating: data.rating,
      ...(data.comment !== undefined ? { comment: data.comment } : {}),
    },
    include: {
      student: { select: { id: true, name: true, avatar: true } },
    },
  });
}

export async function getCourseReviews(
  courseId: string,
  query: ReviewQuery,
) {
  const course = await prisma.course.findFirst({
    where: { id: courseId, isPublished: true },
    select: { id: true },
  });

  if (!course) {
    throw new AppError(404, "Course not found.");
  }

  const where = { courseId };

  const [reviews, total, average] = await prisma.$transaction([
    prisma.review.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { createdAt: "desc" },
      include: {
        student: { select: { id: true, name: true, avatar: true } },
      },
    }),
    prisma.review.count({ where }),
    prisma.review.aggregate({
      where,
      _avg: { rating: true },
    }),
  ]);

  return {
    reviews,
    summary: {
      total,
      averageRating: average._avg.rating ?? 0,
    },
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function updateReview(
  reviewId: string,
  studentId: string,
  data: UpdateReviewInput,
) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
  });

  if (!review) {
    throw new AppError(404, "Review not found.");
  }

  if (review.studentId !== studentId) {
    throw new AppError(403, "You can only update your own review.");
  }

  return prisma.review.update({
    where: { id: reviewId },
    data: {
      ...(data.rating !== undefined ? { rating: data.rating } : {}),
      ...(data.comment !== undefined ? { comment: data.comment } : {}),
    },
    include: {
      student: { select: { id: true, name: true, avatar: true } },
    },
  });
}

export async function deleteReview(reviewId: string, studentId: string) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
  });

  if (!review) {
    throw new AppError(404, "Review not found.");
  }

  if (review.studentId !== studentId) {
    throw new AppError(403, "You can only delete your own review.");
  }

  await prisma.review.delete({ where: { id: reviewId } });
}