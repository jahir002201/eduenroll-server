import type { Request, Response } from "express";
import * as categoryService from "./category.service.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./category.validation.js";

function formatCategory<T extends {
  createdAt: Date;
  updatedAt: Date;
}>(category: T) {
  const { createdAt, updatedAt, ...rest } = category;

  return {
    ...rest,
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

export async function createCategory(req: Request, res: Response) {
  const data = createCategorySchema.parse(req.body);
  const category = await categoryService.createCategory(data);

  res.status(201).json({
    success: true,
    message: "Category created successfully.",
    data: formatCategory(category),
  });
}

export async function getCategories(_req: Request, res: Response) {
  const categories = await categoryService.getCategories();

  res.status(200).json({
    success: true,
    message: "Categories fetched successfully.",
    data: categories.map(formatCategory),
  });
}

export async function getCategoryById(req: Request, res: Response) {
  const id = req.params.id;

  if (typeof id !== "string") {
    res.status(400).json({
      success: false,
      message: "Invalid category ID.",
    });
    return;
  }

  const category = await categoryService.getCategoryById(id);

  res.status(200).json({
    success: true,
    message: "Category fetched successfully.",
    data: formatCategory(category),
  });
}

export async function updateCategory(req: Request, res: Response) {
  const id = req.params.id;

  if (typeof id !== "string") {
    res.status(400).json({
      success: false,
      message: "Invalid category ID.",
    });
    return;
  }

  const data = updateCategorySchema.parse(req.body);
  const category = await categoryService.updateCategory(id, data);

  res.status(200).json({
    success: true,
    message: "Category updated successfully.",
    data: formatCategory(category),
  });
}

export async function deleteCategory(req: Request, res: Response) {
  const id = req.params.id;

  if (typeof id !== "string") {
    res.status(400).json({
      success: false,
      message: "Invalid category ID.",
    });
    return;
  }

  await categoryService.deleteCategory(id);

  res.status(200).json({
    success: true,
    message: "Category deleted successfully.",
    data: null,
  });
}
