import {
  Prisma,
  CourseLevel,
} from "@prisma/client";
import prisma from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";

type CreateCourseData = {
  title: string;
  slug: string;
  description: string;
  thumbnail?: string | undefined;
  price: number;
  level: CourseLevel;
  duration?: number | undefined;
  categoryId: string;
};

type UpdateCourseData = {
  title?: string | undefined;
  slug?: string | undefined;
  description?: string | undefined;
  thumbnail?: string | undefined;
  price?: number | undefined;
  level?: CourseLevel | undefined;
  duration?: number | undefined;
  categoryId?: string | undefined;
};

type CourseQuery = {
  search?: string | undefined;
  categoryId?: string | undefined;
  level?: CourseLevel | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  sortBy: "createdAt" | "price" | "title";
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
};

export async function createCourse(
  instructorId: string,
  data: CreateCourseData,
) {
  const [existingCourse, category] = await Promise.all([
    prisma.course.findUnique({
      where: { slug: data.slug },
    }),
    prisma.category.findUnique({
      where: { id: data.categoryId },
    }),
  ]);

  if (existingCourse) {
    throw new AppError(409, "Course slug already exists.");
  }

  if (!category) {
    throw new AppError(404, "Category not found.");
  }

  return prisma.course.create({
    data: {
      title: data.title,
      slug: data.slug,
      description: data.description,
      price: data.price,
      level: data.level,
      instructorId,
      categoryId: data.categoryId,
      ...(data.thumbnail !== undefined && {
        thumbnail: data.thumbnail,
      }),
      ...(data.duration !== undefined && {
        duration: data.duration,
      }),
    },
    include: {
      category: true,
      instructor: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
    },
  });
}

export async function getCourses(query: CourseQuery) {
  const {
    search,
    categoryId,
    level,
    minPrice,
    maxPrice,
    sortBy,
    sortOrder,
    page,
    limit,
  } = query;

  const where: Prisma.CourseWhereInput = {
    isPublished: true,
    ...(search && {
      title: {
        contains: search,
        mode: "insensitive",
      },
    }),
    ...(categoryId && { categoryId }),
    ...(level && { level }),
    ...((minPrice !== undefined || maxPrice !== undefined) && {
      price: {
        ...(minPrice !== undefined && { gte: minPrice }),
        ...(maxPrice !== undefined && { lte: maxPrice }),
      },
    }),
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        category: true,
        instructor: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        _count: {
          select: {
            enrollments: true,
            reviews: true,
          },
        },
      },
    }),
    prisma.course.count({ where }),
  ]);

  return {
    courses,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getCourseBySlug(slug: string) {
  const course = await prisma.course.findFirst({
    where: {
      slug,
      isPublished: true,
    },
    include: {
      category: true,
      instructor: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
      _count: {
        select: {
          enrollments: true,
          reviews: true,
        },
      },
    },
  });

  if (!course) {
    throw new AppError(404, "Course not found.");
  }

  return course;
}

export async function getInstructorCourses(instructorId: string) {
  return prisma.course.findMany({
    where: { instructorId },
    include: {
      category: true,
      _count: {
        select: {
          enrollments: true,
          reviews: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateCourse(
  courseId: string,
  instructorId: string,
  data: UpdateCourseData,
) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
  });

  if (!course) {
    throw new AppError(404, "Course not found.");
  }

  if (course.instructorId !== instructorId) {
    throw new AppError(403, "You can only update your own courses.");
  }

  if (data.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      throw new AppError(404, "Category not found.");
    }
  }

  if (data.slug && data.slug !== course.slug) {
    const duplicate = await prisma.course.findUnique({
      where: { slug: data.slug },
    });

    if (duplicate) {
      throw new AppError(409, "Course slug already exists.");
    }
  }

  return prisma.course.update({
    where: { id: courseId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.slug !== undefined && { slug: data.slug }),
      ...(data.description !== undefined && {
        description: data.description,
      }),
      ...(data.thumbnail !== undefined && {
        thumbnail: data.thumbnail,
      }),
      ...(data.price !== undefined && { price: data.price }),
      ...(data.level !== undefined && { level: data.level }),
      ...(data.duration !== undefined && {
        duration: data.duration,
      }),
      ...(data.categoryId !== undefined && {
        categoryId: data.categoryId,
      }),
    },
    include: {
      category: true,
      instructor: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
    },
  });
}

export async function deleteCourse(
  courseId: string,
  instructorId: string,
) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
  });

  if (!course) {
    throw new AppError(404, "Course not found.");
  }

    const enrollmentCount = await prisma.enrollment.count({
    where: { courseId },
    });

    if (enrollmentCount > 0) {
        throw new AppError(
            400,
            "Cannot delete a course that has enrollments.",
        );
    }

  if (course.instructorId !== instructorId) {
    throw new AppError(403, "You can only delete your own courses.");
  }

  await prisma.course.delete({
    where: { id: courseId },
  });
}


export async function updateCoursePublishStatus(
  courseId: string,
  isPublished: boolean,
  instructorId?: string,
) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
  });

  if (!course) {
    throw new AppError(404, "Course not found.");
  }

  if (instructorId && course.instructorId !== instructorId) {
    throw new AppError(
      403,
      "You can only manage your own courses.",
    );
  }

  return prisma.course.update({
    where: { id: courseId },
    data: { isPublished },
    include: {
      category: true,
      instructor: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
    },
  });
}

export async function getAllCoursesForAdmin() {
  return prisma.course.findMany({
    include: {
      category: true,
      instructor: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      _count: {
        select: {
          enrollments: true,
          reviews: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
