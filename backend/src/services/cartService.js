import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import { MAX_CART_QUANTITY } from "../utils/constants.js";
import { toKobo, fromKobo } from "../utils/money.js";

const tooMany = () =>
  new AppError(400, `Quantity must be a whole number from 1 to ${MAX_CART_QUANTITY}`);

const notInCart = () => new AppError(404, "That meal is not in your cart");

// Reads the user's cart and works out the prices.
export const getCart = async (userId) => {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { food: true } } },
  });

  let totalKobo = 0;

  const items = (cart?.items ?? []).map(({ foodId, quantity, food }) => {
    const subtotalKobo = toKobo(food.price) * quantity;
    if (food.isAvailable) totalKobo += subtotalKobo; // sold out meals are not charged

    return {
      foodId,
      name: food.name,
      unitPrice: Number(food.price),
      quantity,
      subtotal: fromKobo(subtotalKobo),
      isAvailable: food.isAvailable,
    };
  });

  return { items, total: fromKobo(totalKobo) };
};

// Adding a meal that is already in the cart increases its quantity.
export const addItem = async (userId, { foodId, quantity }) => {
  // The meal must exist and be available
  const food = await prisma.food.findUnique({ where: { id: foodId } });
  if (!food) throw new AppError(404, "Meal not found");
  if (!food.isAvailable) throw new AppError(409, "This meal is not available right now");

  // Get the user's cart, creating it the first time
  const cart = await prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });

  // Add to what is already there, without going over the limit
  const key = { cartId_foodId: { cartId: cart.id, foodId } };
  const existing = await prisma.cartItem.findUnique({ where: key });
  const newQuantity = (existing?.quantity ?? 0) + quantity;

  if (newQuantity > MAX_CART_QUANTITY) throw tooMany();

  await prisma.cartItem.upsert({
    where: key,
    update: { quantity: newQuantity },
    create: { cartId: cart.id, foodId, quantity: newQuantity },
  });

  return getCart(userId);
};

// The new quantity REPLACES the old one.
export const updateItem = async (userId, foodId, quantity) => {
  // Looking the cart up by the logged-in user means nobody can edit another person's cart
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) throw notInCart();

  try {
    await prisma.cartItem.update({
      where: { cartId_foodId: { cartId: cart.id, foodId } },
      data: { quantity },
    });
  } catch (error) {
    throw error.code === "P2025" ? notInCart() : error;
  }

  return getCart(userId);
};

export const removeItem = async (userId, foodId) => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) throw notInCart();

  try {
    await prisma.cartItem.delete({
      where: { cartId_foodId: { cartId: cart.id, foodId } },
    });
  } catch (error) {
    throw error.code === "P2025" ? notInCart() : error;
  }

  return getCart(userId);
};
