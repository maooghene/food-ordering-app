import { z } from "zod";
import { MAX_CART_QUANTITY } from "../utils/constants.js";
import { loose } from "./common.js";

const QUANTITY_MESSAGE = `Quantity must be a whole number from 1 to ${MAX_CART_QUANTITY}`;

// Whole number from 1 to 20. Form data sends text, so "2" is accepted too.
const quantity = loose()
  .transform((value) => (typeof value === "number" || typeof value === "string" ? Number(value) : NaN))
  .refine((number) => Number.isInteger(number) && number >= 1 && number <= MAX_CART_QUANTITY, QUANTITY_MESSAGE);

// Any non-empty text: an id that matches no meal simply gets a 404 from the service
const foodId = z.string({ error: "foodId is required" }).min(1, "foodId is required");

export const addToCartSchema = {
  // quantity is 1 when it is not sent
  body: z.object({ foodId, quantity: z.preprocess((value) => value ?? 1, quantity) }),
};

export const updateCartItemSchema = {
  params: z.object({ foodId }),
  body: z.object({ quantity }),
};

export const removeFromCartSchema = {
  params: z.object({ foodId }),
};
