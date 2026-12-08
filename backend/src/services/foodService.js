import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import { getPagination, buildMeta } from "../utils/pagination.js";

const mealNotFound = () => new AppError(404, "Meal not found");

// Prisma throws P2025 when updating or deleting a row that does not exist
const handleMissing = (error) => {
  throw error.code === "P2025" ? mealNotFound() : error;
};

// Only meals that are available are listed.
export const listFoods = async ({ page, limit, search, minPrice, maxPrice }) => {
  const where = { isAvailable: true };

  if (search) where.name = { contains: search, mode: "insensitive" };

  const price = {};
  if (minPrice !== undefined) price.gte = minPrice;
  if (maxPrice !== undefined) price.lte = maxPrice;
  if (Object.keys(price).length > 0) where.price = price;

  const pagination = getPagination({ page, limit });

  const [foods, total] = await Promise.all([
    prisma.food.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.food.count({ where }),
  ]);

  return { foods, meta: buildMeta(pagination, total) };
};

export const getFood = async (id) => {
  const food = await prisma.food.findUnique({ where: { id } });
  if (!food) throw mealNotFound();
  return food;
};

export const createFood = (data) => prisma.food.create({ data });

export const updateFood = async (id, data) => {
  try {
    return await prisma.food.update({ where: { id }, data });
  } catch (error) {
    return handleMissing(error);
  }
};

// Past orders are safe: they keep their own copy of the meal name and price.
export const deleteFood = async (id) => {
  try {
    await prisma.food.delete({ where: { id } });
  } catch (error) {
    handleMissing(error);
  }
};
