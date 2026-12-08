// Admin only: userAuth checks the token, then adminAuth checks the role.
import express from "express";
import { createFood, updateFood, deleteFood } from "../controllers/foodController.js";
import { getAllOrders, updateOrderStatus } from "../controllers/orderController.js";
import userAuth from "../middleware/userAuth.js";
import adminAuth from "../middleware/adminAuth.js";

const adminRouter = express.Router();

adminRouter.post("/foods", userAuth, adminAuth, createFood);
adminRouter.put("/foods/:id", userAuth, adminAuth, updateFood);
adminRouter.delete("/foods/:id", userAuth, adminAuth, deleteFood);
adminRouter.get("/orders", userAuth, adminAuth, getAllOrders);
adminRouter.patch("/orders/:id/status", userAuth, adminAuth, updateOrderStatus);

export default adminRouter;
