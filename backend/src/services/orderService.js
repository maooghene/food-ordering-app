import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import { ORDER_TRANSITIONS } from "../utils/constants.js";
import { toKobo, fromKobo } from "../utils/money.js";
import { getPagination, buildMeta } from "../utils/pagination.js";

const orderNotFound = () => new AppError(404, "Order not found");

// Turns the cart into an order.
export const placeOrder = async (userId) => {
  // 1. Get the cart, with the current meal details
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { food: true } } },
  });

  if (!cart || cart.items.length === 0) throw new AppError(400, "Your cart is empty");

  // 2. Every meal must still be available
  const soldOut = cart.items.filter((item) => !item.food.isAvailable);
  if (soldOut.length > 0) {
    const names = soldOut.map((item) => item.food.name).join(", ");
    throw new AppError(409, `Remove unavailable meals first: ${names}`);
  }

  // 3. Work out the total from database prices
  const totalKobo = cart.items.reduce((sum, item) => sum + toKobo(item.food.price) * item.quantity, 0);

  // 4. A transaction: both steps happen, or neither does
  return prisma.$transaction(async (tx) => {
      // Empty the cart first. If another request already did, stop here,
      // so a double click cannot create two orders.
      const removed = await tx.cartItem.deleteMany({
        where: { id: { in: cart.items.map((item) => item.id) } },
      });
      if (removed.count !== cart.items.length) {
        throw new AppError(409, "Your cart changed. Check it and try again");
      }

      return tx.order.create({
        data: {
          userId,
          totalAmount: fromKobo(totalKobo),
          // copy name and price, so later menu changes don't alter this order
          items: {
            create: cart.items.map((item) => ({
              foodId: item.foodId,
              foodName: item.food.name,
              unitPrice: item.food.price,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });
  });
};

// One page of orders. Used by both the customer list and the admin list.
// "where" decides whose orders: { userId } for a customer, {} for an admin.
export const listOrders = async (where, { page, limit, status }) => {
  const filter = status ? { ...where, status } : where;
  const pagination = getPagination({ page, limit });

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: filter,
      include: { items: true },
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.order.count({ where: filter }),
  ]);

  return { orders, meta: buildMeta(pagination, total) };
};

// Filtering by userId too means another person's order looks like it doesn't exist
export const getUserOrder = async (userId, orderId) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { items: true },
  });
  if (!order) throw orderNotFound();
  return order;
};

// Admin: move an order along. Only the moves in ORDER_TRANSITIONS are allowed.
export const updateOrderStatus = async (orderId, status) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw orderNotFound();

  if (!ORDER_TRANSITIONS[order.status].includes(status)) {
    throw new AppError(409, `An order cannot move from ${order.status} to ${status}`);
  }

  // Only update if nobody else changed the status in the meantime
  const result = await prisma.order.updateMany({
    where: { id: order.id, status: order.status },
    data: { status },
  });
  if (result.count === 0) throw new AppError(409, "The order just changed. Try again");

  return { ...order, status };
};
