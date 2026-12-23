import type { NextFunction, Request, Response } from "express";
import * as courseService from "./course.service.js";
import {
  createCourseSchema,
  updateCourseSchema,
  courseQuerySchema,
  publishCourseSchema,
} from "./course.validation.js";
import { getAllCoursesForAdmin, updateCoursePublishStatus } from "./course.service.js";

function formatTimestamps<T extends {
  createdAt: Date;
  updatedAt: Date;
}>(item: T) {
  const { createdAt, updatedAt, ...rest } = item;

  return {
    ...rest,
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

function formatCourse<T extends {
  createdAt: Date;
  updatedAt: Date;
  category: {
    createdAt: Date;
    updatedAt: Date;
  };
}>(course: T) {
  return {
    ...formatTimestamps(course),
    category: formatTimestamps(course.category),
  };
}

export async function createCourse(req: Request, res: Response) {
  const data = createCourseSchema.parse(req.body);

  const course = await courseService.createCourse(
    req.user!.id,
    data,
  );

  res.status(201).json({
    success: true,
    message: "Course created successfully.",
    data: formatCourse(course),
  });
}

export async function getCourses(req: Request, res: Response) {
  const query = courseQuerySchema.parse(req.query);
  const result = await courseService.getCourses(query);

  res.status(200).json({
    success: true,
    message: "Courses fetched successfully.",
    data: {
      ...result,
      courses: result.courses.map(formatCourse),
    },
  });
}

export async function getCourseBySlug(req: Request, res: Response) {
  const slug = req.params.slug;

  if (typeof slug !== "string") {
    res.status(400).json({
      success: false,
      message: "Invalid course slug.",
    });
    return;
  }

  const course = await courseService.getCourseBySlug(slug);

  res.status(200).json({
    success: true,
    message: "Course fetched successfully.",
    data: formatCourse(course),
  });
}

export async function getInstructorCourses(
  req: Request,
  res: Response,
) {
  const courses = await courseService.getInstructorCourses(
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Instructor courses fetched successfully.",
    data: courses.map(formatCourse),
  });
}

export async function updateCourse(req: Request, res: Response) {
  const courseId = req.params.id;

  if (typeof courseId !== "string") {
    res.status(400).json({
      success: false,
      message: "Invalid course ID.",
    });
    return;
  }

  const data = updateCourseSchema.parse(req.body);

  const course = await courseService.updateCourse(
    courseId,
    req.user!.id,
    data,
  );

  res.status(200).json({
    success: true,
    message: "Course updated successfully.",
    data: formatCourse(course),
  });
}

export async function deleteCourse(req: Request, res: Response) {
  const courseId = req.params.id;

  if (typeof courseId !== "string") {
    res.status(400).json({
      success: false,
      message: "Invalid course ID.",
    });
    return;
  }

  await courseService.deleteCourse(courseId, req.user!.id);

  res.status(200).json({
    success: true,
    message: "Course deleted successfully.",
    data: null,
  });
}

export async function updatePublishStatus(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const courseId =
      typeof req.params.id === "string" ? req.params.id : "";

    const { isPublished } = publishCourseSchema.parse(req.body);

    const course = await updateCoursePublishStatus(
      courseId,
      isPublished,
      req.user!.id,
    );

    res.status(200).json({
      success: true,
      message: `Course ${isPublished ? "published" : "unpublished"} successfully.`,
      data: formatCourse(course),
    });
  } catch (error) {
    next(error);
  }
}

export async function adminGetAllCourses(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const courses = await getAllCoursesForAdmin();

    res.status(200).json({
      success: true,
      message: "Courses fetched successfully.",
      data: courses.map(formatCourse),
    });
  } catch (error) {
    next(error);
  }
}