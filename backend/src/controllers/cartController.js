import prisma from "../config/prisma.js";

const MAX_QUANTITY = 20; // the most of one meal a cart can hold

// Whole number from 1 to 20. Form data sends text, so "2" is accepted too.
const readQuantity = (value) => {
  const number = typeof value === "number" || typeof value === "string" ? Number(value) : NaN;
  return Number.isInteger(number) && number >= 1 && number <= MAX_QUANTITY ? number : null;
};

const badQuantity = (res) =>
  res.status(400).json({ success: false, message: `Quantity must be a whole number from 1 to ${MAX_QUANTITY}` });

const notInCart = (res) => res.status(404).json({ success: false, message: "That meal is not in your cart" });

// Reads the user's cart and works out the prices.
// Prices are added up in kobo (whole numbers) to avoid decimal rounding errors.
const buildCart = async (userId) => {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { food: true } } },
  });

  let totalKobo = 0;

  const items = (cart?.items ?? []).map(({ foodId, quantity, food }) => {
    const subtotalKobo = Math.round(Number(food.price) * 100) * quantity;
    if (food.isAvailable) totalKobo += subtotalKobo; // sold out meals are not charged

    return {
      foodId,
      name: food.name,
      unitPrice: Number(food.price),
      quantity,
      subtotal: subtotalKobo / 100,
      isAvailable: food.isAvailable,
    };
  });

  return { items, total: totalKobo / 100 };
};

// GET /api/cart
// Needs: a token
export const getCart = async (req, res) => {
  try {
    const cart = await buildCart(req.user.id);
    return res.json({ success: true, message: "Cart retrieved", data: cart });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not get your cart" });
  }
};

// POST /api/cart
// Needs: a token, foodId. Optional: quantity (1 if not sent)
// Adding a meal that is already in the cart increases its quantity.
export const addToCart = async (req, res) => {
  // 1. Check the input
  const { foodId } = req.body || {};
  const quantity = readQuantity(req.body?.quantity ?? 1);

  if (typeof foodId !== "string" || !foodId) {
    return res.status(400).json({ success: false, message: "foodId is required" });
  }
  if (!quantity) return badQuantity(res);

  try {
    // 2. The meal must exist and be available
    const food = await prisma.food.findUnique({ where: { id: foodId } });
    if (!food) {
      return res.status(404).json({ success: false, message: "Meal not found" });
    }
    if (!food.isAvailable) {
      return res.status(409).json({ success: false, message: "This meal is not available right now" });
    }

    // 3. Get the user's cart, creating it the first time
    const cart = await prisma.cart.upsert({
      where: { userId: req.user.id },
      update: {},
      create: { userId: req.user.id },
    });

    // 4. Add to what is already there, without going over the limit
    const key = { cartId_foodId: { cartId: cart.id, foodId } };
    const existing = await prisma.cartItem.findUnique({ where: key });
    const newQuantity = (existing?.quantity ?? 0) + quantity;

    if (newQuantity > MAX_QUANTITY) return badQuantity(res);

    await prisma.cartItem.upsert({
      where: key,
      update: { quantity: newQuantity },
      create: { cartId: cart.id, foodId, quantity: newQuantity },
    });

    // 5. Send back the whole cart
    const data = await buildCart(req.user.id);
    return res.status(201).json({ success: true, message: "Meal added to cart", data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not add to your cart" });
  }
};

// PUT /api/cart/:foodId
// Needs: a token, quantity (this REPLACES the old quantity)
export const updateCartItem = async (req, res) => {
  const quantity = readQuantity(req.body?.quantity);
  if (!quantity) return badQuantity(res);

  try {
    // Looking the cart up by the logged-in user means nobody can edit another person's cart
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) return notInCart(res);

    await prisma.cartItem.update({
      where: { cartId_foodId: { cartId: cart.id, foodId: req.params.foodId } },
      data: { quantity },
    });

    const data = await buildCart(req.user.id);
    return res.json({ success: true, message: "Cart updated", data });
  } catch (error) {
    if (error.code === "P2025") return notInCart(res);
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not update your cart" });
  }
};

// DELETE /api/cart/:foodId
// Needs: a token
export const removeFromCart = async (req, res) => {
  try {
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) return notInCart(res);

    await prisma.cartItem.delete({
      where: { cartId_foodId: { cartId: cart.id, foodId: req.params.foodId } },
    });

    const data = await buildCart(req.user.id);
    return res.json({ success: true, message: "Meal removed from cart", data });
  } catch (error) {
    if (error.code === "P2025") return notInCart(res);
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not remove the meal" });
  }
};
