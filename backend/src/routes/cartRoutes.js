// Every cart route needs a logged-in user.
import express from "express";
import { getCart, addToCart, updateCartItem, removeFromCart } from "../controllers/cartController.js";
import userAuth from "../middleware/userAuth.js";
import validate from "../middleware/validate.js";
import { addToCartSchema, updateCartItemSchema, removeFromCartSchema } from "../validations/cartValidation.js";
import asyncHandler from "../utils/asyncHandler.js";

const cartRouter = express.Router();

cartRouter.use(userAuth);

cartRouter.get("/", asyncHandler(getCart));
cartRouter.post("/", validate(addToCartSchema), asyncHandler(addToCart));
cartRouter.put("/:foodId", validate(updateCartItemSchema), asyncHandler(updateCartItem));
cartRouter.delete("/:foodId", validate(removeFromCartSchema), asyncHandler(removeFromCart));

export default cartRouter;
