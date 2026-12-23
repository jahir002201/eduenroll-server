import type { Request, Response, NextFunction } from "express";
import {
  createEnrollmentSchema,
  enrollmentQuerySchema,
  enrollmentIdSchema,
} from "./enrollment.validation.js";
import {
  createEnrollment,
  getMyEnrollments,
  getInstructorEnrollments,
  getAllEnrollments,
  completeEnrollment,
} from "./enrollment.service.js";

// Format timestamps
function formatTimestamps<
  T extends { createdAt: Date; updatedAt: Date }
>(item: T) {
  const { createdAt, updatedAt, ...rest } = item;

  return {
    ...rest,
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

// Format enrollment and nested course/category timestamps
function formatEnrollment(enrollment: any) {
  const {
    createdAt,
    updatedAt,
    enrolledAt,
    course,
    ...rest
  } = enrollment;

  const {
    createdAt: courseCreatedAt,
    updatedAt: courseUpdatedAt,
    category,
    ...courseRest
  } = course;

  return {
    ...rest,
    enrolled_at: enrolledAt,
    created_at: createdAt,
    updated_at: updatedAt,
    course: {
      ...courseRest,
      created_at: courseCreatedAt,
      updated_at: courseUpdatedAt,
      ...(category
        ? { category: formatTimestamps(category) }
        : {}),
    },
  };
}

export async function studentCreateEnrollment(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { courseId } = createEnrollmentSchema.parse(req.body);

    const enrollment = await createEnrollment(
      req.user!.id,
      courseId,
    );

    res.status(201).json({
      success: true,
      message: "Course enrollment created successfully.",
      data: formatEnrollment(enrollment),
    });
  } catch (error) {
    next(error);
  }
}

export async function studentGetMyEnrollments(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const query = enrollmentQuerySchema.parse(req.query);

    const result = await getMyEnrollments(
      req.user!.id,
      query,
    );

    res.status(200).json({
      success: true,
      message: "Your enrollments fetched successfully.",
      data: {
        ...result,
        enrollments: result.enrollments.map(formatEnrollment),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function instructorGetEnrollments(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const query = enrollmentQuerySchema.parse(req.query);

    const result = await getInstructorEnrollments(
      req.user!.id,
      query,
    );

    res.status(200).json({
      success: true,
      message: "Course enrollments fetched successfully.",
      data: {
        ...result,
        enrollments: result.enrollments.map(formatEnrollment),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function adminGetAllEnrollments(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const query = enrollmentQuerySchema.parse(req.query);

    const result = await getAllEnrollments(query);

    res.status(200).json({
      success: true,
      message: "All enrollments fetched successfully.",
      data: {
        ...result,
        enrollments: result.enrollments.map(formatEnrollment),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function instructorCompleteEnrollment(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { id } = enrollmentIdSchema.parse(req.params);

    const enrollment = await completeEnrollment(
      req.user!.id,
      id,
    );

    res.status(200).json({
      success: true,
      message: "Enrollment completed successfully.",
      data: enrollment,
    });
  } catch (error) {
    next(error);
  }
}