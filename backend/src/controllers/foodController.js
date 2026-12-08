import * as foodService from "../services/foodService.js";
import { sendSuccess } from "../utils/apiResponse.js";

// GET /api/foods?search=&minPrice=&maxPrice=&page=&limit=
export const getFoods = async (req, res) => {
  const { foods, meta } = await foodService.listFoods(req.validated.query);
  return sendSuccess(res, { message: "Meals retrieved", data: { foods }, meta });
};

// GET /api/foods/:id
export const getFood = async (req, res) => {
  const food = await foodService.getFood(req.validated.params.id);
  return sendSuccess(res, { message: "Meal retrieved", data: { food } });
};

// POST /api/admin/foods
export const createFood = async (req, res) => {
  const food = await foodService.createFood(req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: "Meal created", data: { food } });
};

// PUT /api/admin/foods/:id
export const updateFood = async (req, res) => {
  const food = await foodService.updateFood(req.validated.params.id, req.validated.body);
  return sendSuccess(res, { message: "Meal updated", data: { food } });
};

// DELETE /api/admin/foods/:id
export const deleteFood = async (req, res) => {
  await foodService.deleteFood(req.validated.params.id);
  return sendSuccess(res, { message: "Meal deleted" });
};
