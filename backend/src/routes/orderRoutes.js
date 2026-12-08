// Customer order routes. The admin ones are in adminRoutes.js.
import express from "express";
import { placeOrder, getMyOrders, getMyOrder } from "../controllers/orderController.js";
import userAuth from "../middleware/userAuth.js";

const orderRouter = express.Router();

orderRouter.post("/", userAuth, placeOrder);
orderRouter.get("/", userAuth, getMyOrders);
orderRouter.get("/:id", userAuth, getMyOrder);

export default orderRouter;
