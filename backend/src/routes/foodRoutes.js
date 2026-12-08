// Public: anyone can see the meals.
import express from "express";
import { getFoods, getFood } from "../controllers/foodController.js";

const foodRouter = express.Router();

foodRouter.get("/", getFoods);
foodRouter.get("/:id", getFood);

export default foodRouter;
