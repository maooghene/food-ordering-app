// Admin only: userAuth checks the token, then adminAuth checks the role.
import express from "express";
import { createFood, updateFood, deleteFood } from "../controllers/foodController.js";
import { getAllOrders, updateOrderStatus } from "../controllers/orderController.js";
import userAuth from "../middleware/userAuth.js";
import adminAuth from "../middleware/adminAuth.js";
import validate from "../middleware/validate.js";
import { createFoodSchema, updateFoodSchema, foodIdSchema } from "../validations/foodValidation.js";
import { listOrdersSchema, updateOrderStatusSchema } from "../validations/orderValidation.js";
import asyncHandler from "../utils/asyncHandler.js";

const adminRouter = express.Router();

adminRouter.use(userAuth, adminAuth);

adminRouter.post("/foods", validate(createFoodSchema), asyncHandler(createFood));
adminRouter.put("/foods/:id", validate(updateFoodSchema), asyncHandler(updateFood));
adminRouter.delete("/foods/:id", validate(foodIdSchema), asyncHandler(deleteFood));
adminRouter.get("/orders", validate(listOrdersSchema), asyncHandler(getAllOrders));
adminRouter.patch("/orders/:id/status", validate(updateOrderStatusSchema), asyncHandler(updateOrderStatus));

export default adminRouter;
