// Customer order routes. The admin ones are in adminRoutes.js.
import express from "express";
import { placeOrder, getMyOrders, getMyOrder } from "../controllers/orderController.js";
import userAuth from "../middleware/userAuth.js";
import validate from "../middleware/validate.js";
import { listOrdersSchema, orderIdSchema } from "../validations/orderValidation.js";
import asyncHandler from "../utils/asyncHandler.js";

const orderRouter = express.Router();

orderRouter.use(userAuth);

orderRouter.post("/", asyncHandler(placeOrder));
orderRouter.get("/", validate(listOrdersSchema), asyncHandler(getMyOrders));
orderRouter.get("/:id", validate(orderIdSchema), asyncHandler(getMyOrder));

export default orderRouter;
