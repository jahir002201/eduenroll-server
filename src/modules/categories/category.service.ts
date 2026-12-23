import prisma from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";

type CategoryData = {
  name: string;
  slug: string;
  description?: string | undefined;
  image?: string | undefined;
};

type CategoryUpdateData = {
  name?: string | undefined;
  slug?: string | undefined;
  description?: string | undefined;
  image?: string | undefined;
};

export async function createCategory(data: CategoryData) {
  const existing = await prisma.category.findFirst({
    where: {
      OR: [{ name: data.name }, { slug: data.slug }],
    },
  });

  if (existing) {
    throw new AppError(409, "Category already exists.");
  }

  return prisma.category.create({
    data: {
      name: data.name,
      slug: data.slug,
      ...(data.description !== undefined && {
        description: data.description,
      }),
      ...(data.image !== undefined && {
        image: data.image,
      }),
    },
  });
}

export async function getCategories() {
  return prisma.category.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { courses: true } },
    },
  });
}

export async function getCategoryById(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      _count: { select: { courses: true } },
    },
  });

  if (!category) {
    throw new AppError(404, "Category not found.");
  }

  return category;
}

export async function updateCategory(
  id: string,
  data: CategoryUpdateData,
) {
  const category = await prisma.category.findUnique({ where: { id } });

  if (!category) {
    throw new AppError(404, "Category not found.");
  }

  const duplicate = await prisma.category.findFirst({
    where: {
      id: { not: id },
      OR: [
        ...(data.name ? [{ name: data.name }] : []),
        ...(data.slug ? [{ slug: data.slug }] : []),
      ],
    },
  });

  if (duplicate) {
    throw new AppError(409, "Category name or slug already exists.");
  }

  return prisma.category.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.slug !== undefined && { slug: data.slug }),
      ...(data.description !== undefined && {
        description: data.description,
      }),
      ...(data.image !== undefined && { image: data.image }),
    },
  });
}

export async function deleteCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { courses: true } } },
  });

  if (!category) {
    throw new AppError(404, "Category not found.");
  }

  if (category._count.courses > 0) {
    throw new AppError(400, "Cannot delete a category that has courses.");
  }

  await prisma.category.delete({ where: { id } });
}
