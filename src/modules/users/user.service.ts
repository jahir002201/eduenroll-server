import { Prisma, UserRole, EnrollmentStatus, PaymentStatus } from "@prisma/client";
import prisma from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";


type UserQuery = {
  search?: string | undefined;
  role?: UserRole | undefined;
  isBlocked?: boolean | undefined;
  page: number;
  limit: number;
};

export async function getAllUsers(query: UserQuery) {
  const { search, role, isBlocked, page, limit } = query;

  const where: Prisma.UserWhereInput = {
    ...(role !== undefined ? { role } : {}),
    ...(isBlocked !== undefined ? { isBlocked } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateUserRole(
  adminId: string,
  userId: string,
  role: UserRole,
) {
  if (adminId === userId) {
    throw new AppError(
      403,
      "You cannot change your own role.",
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(404, "User not found.");
  }

  if (user.role === role) {
    throw new AppError(
      400,
      "User already has this role.",
    );
  }

  // Prevent removing the last admin.
  if (user.role === UserRole.ADMIN) {
    const adminCount = await prisma.user.count({
      where: { role: UserRole.ADMIN },
    });

    if (adminCount <= 1) {
      throw new AppError(
        409,
        "Cannot change the role of the last admin.",
      );
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: { role },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isBlocked: true,
      updatedAt: true,
    },
  });
}

export async function updateUserBlockStatus(
  adminId: string,
  userId: string,
  isBlocked: boolean,
) {
  if (adminId === userId) {
    throw new AppError(
      403,
      "You cannot block your own account.",
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(404, "User not found.");
  }

  if (user.isBlocked === isBlocked) {
    throw new AppError(
      400,
      isBlocked
        ? "User is already blocked."
        : "User is already unblocked.",
    );
  }

  // Prevent blocking the last admin.
  if (isBlocked && user.role === UserRole.ADMIN) {
    const adminCount = await prisma.user.count({
      where: { role: UserRole.ADMIN },
    });

    if (adminCount <= 1) {
      throw new AppError(
        409,
        "Cannot block the last admin.",
      );
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: { isBlocked },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isBlocked: true,
      updatedAt: true,
    },
  });
}

export async function getAdminDashboardStats() {
  const [
    totalUsers,
    totalStudents,
    totalInstructors,
    totalCourses,
    publishedCourses,
    totalEnrollments,
    activeEnrollments,
    totalPayments,
    successfulPayments,
    revenue,
  ] = await prisma.$transaction([
    prisma.user.count(),

    prisma.user.count({
      where: { role: UserRole.STUDENT },
    }),

    prisma.user.count({
      where: { role: UserRole.INSTRUCTOR },
    }),

    prisma.course.count(),

    prisma.course.count({
      where: { isPublished: true },
    }),

    prisma.enrollment.count(),

    prisma.enrollment.count({
      where: { status: EnrollmentStatus.ACTIVE },
    }),

    prisma.payment.count(),

    prisma.payment.count({
      where: { status: PaymentStatus.SUCCESS },
    }),

    prisma.payment.aggregate({
      where: { status: PaymentStatus.SUCCESS },
      _sum: { amount: true },
    }),
  ]);

  return {
    users: {
      total: totalUsers,
      students: totalStudents,
      instructors: totalInstructors,
    },
    courses: {
      total: totalCourses,
      published: publishedCourses,
    },
    enrollments: {
      total: totalEnrollments,
      active: activeEnrollments,
    },
    payments: {
      total: totalPayments,
      successful: successfulPayments,
      totalRevenue: revenue._sum.amount ?? 0,
      currency: "BDT",
    },
  };
}