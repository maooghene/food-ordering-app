// Public: anyone can see the meals.
import express from "express";
import { getFoods, getFood } from "../controllers/foodController.js";
import validate from "../middleware/validate.js";
import { listFoodsSchema, foodIdSchema } from "../validations/foodValidation.js";
import asyncHandler from "../utils/asyncHandler.js";

const foodRouter = express.Router();

foodRouter.get("/", validate(listFoodsSchema), asyncHandler(getFoods));
foodRouter.get("/:id", validate(foodIdSchema), asyncHandler(getFood));

export default foodRouter;
