import * as cartService from "../services/cartService.js";
import { sendSuccess } from "../utils/apiResponse.js";

// GET /api/cart
export const getCart = async (req, res) => {
  const data = await cartService.getCart(req.user.id);
  return sendSuccess(res, { message: "Cart retrieved", data });
};

// POST /api/cart  { foodId, quantity? }
export const addToCart = async (req, res) => {
  const data = await cartService.addItem(req.user.id, req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: "Meal added to cart", data });
};

// PUT /api/cart/:foodId  { quantity }
export const updateCartItem = async (req, res) => {
  const data = await cartService.updateItem(req.user.id, req.validated.params.foodId, req.validated.body.quantity);
  return sendSuccess(res, { message: "Cart updated", data });
};

// DELETE /api/cart/:foodId
export const removeFromCart = async (req, res) => {
  const data = await cartService.removeItem(req.user.id, req.validated.params.foodId);
  return sendSuccess(res, { message: "Meal removed from cart", data });
};
