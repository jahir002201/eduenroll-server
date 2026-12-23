import { EnrollmentStatus, Prisma } from "@prisma/client";
import prisma from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";

type EnrollmentQuery = {
  status?: EnrollmentStatus | undefined;
  page: number;
  limit: number;
};

export async function createEnrollment(
  studentId: string,
  courseId: string,
) {
  const course = await prisma.course.findFirst({
    where: {
      id: courseId,
      isPublished: true,
    },
  });

  if (!course) {
    throw new AppError(404, "Published course not found.");
  }

  const existingEnrollment = await prisma.enrollment.findUnique({
    where: {
      studentId_courseId: {
        studentId,
        courseId,
      },
    },
  });

  if (existingEnrollment) {
    throw new AppError(
      409,
      "You are already enrolled in this course.",
    );
  }

  return prisma.enrollment.create({
    data: {
      studentId,
      courseId,
      status: EnrollmentStatus.PENDING,
    },
    include: {
      course: {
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
      },
    },
  });
}

export async function getMyEnrollments(
  studentId: string,
  query: EnrollmentQuery,
) {
  const where: Prisma.EnrollmentWhereInput = {
    studentId,
    ...(query.status ? { status: query.status } : {}),
  };

  const [enrollments, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      include: {
        course: {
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
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.enrollment.count({ where }),
  ]);

  return {
    enrollments,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getInstructorEnrollments(
  instructorId: string,
  query: EnrollmentQuery,
) {
  const where: Prisma.EnrollmentWhereInput = {
    course: { instructorId },
    ...(query.status ? { status: query.status } : {}),
  };

  const [enrollments, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            price: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.enrollment.count({ where }),
  ]);

  return {
    enrollments,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getAllEnrollments(
  query: EnrollmentQuery,
) {
  const where: Prisma.EnrollmentWhereInput = {
    ...(query.status ? { status: query.status } : {}),
  };

  const [enrollments, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.enrollment.count({ where }),
  ]);

  return {
    enrollments,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function completeEnrollment(
  instructorId: string,
  enrollmentId: string,
) {
  const enrollment = await prisma.enrollment.findFirst({
    where: {
      id: enrollmentId,
      course: {
        instructorId,
      },
    },
  });

  if (!enrollment) {
    throw new AppError(404, "Enrollment not found.");
  }

  if (enrollment.status !== EnrollmentStatus.ACTIVE) {
    throw new AppError(
      400,
      "Only active enrollments can be completed.",
    );
  }

  return prisma.enrollment.update({
    where: {
      id: enrollmentId,
    },
    data: {
      status: EnrollmentStatus.COMPLETED,
    },
  });
}