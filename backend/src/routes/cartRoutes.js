// Every cart route needs a logged-in user.
import express from "express";
import { getCart, addToCart, updateCartItem, removeFromCart } from "../controllers/cartController.js";
import userAuth from "../middleware/userAuth.js";

const cartRouter = express.Router();

cartRouter.get("/", userAuth, getCart);
cartRouter.post("/", userAuth, addToCart);
cartRouter.put("/:foodId", userAuth, updateCartItem);
cartRouter.delete("/:foodId", userAuth, removeFromCart);

export default cartRouter;
