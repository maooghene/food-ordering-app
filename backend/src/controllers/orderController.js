import prisma from "../config/prisma.js";

const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Which status an order may move to next. An empty list means it is finished.
const NEXT_STATUS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

const notFound = (res) => res.status(404).json({ success: false, message: "Order not found" });

const badId = (res) => res.status(400).json({ success: false, message: "Invalid order id" });

// One page of orders, used by both the customer list and the admin list
const sendOrders = async (req, res, where) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 100000);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

  const { status } = req.query;
  if (status !== undefined) {
    if (!Object.keys(NEXT_STATUS).includes(status)) {
      return res.status(400).json({ success: false, message: "Unknown order status" });
    }
    where.status = status;
  }

  try {
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);

    return res.json({
      success: true,
      message: "Orders retrieved",
      data: { orders },
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not get orders" });
  }
};

// POST /api/orders
// Needs: a token and a cart with meals in it. No body.
export const placeOrder = async (req, res) => {
  try {
    // 1. Get the cart, with the current meal details
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: { items: { include: { food: true } } },
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: "Your cart is empty" });
    }

    // 2. Every meal must still be available
    const soldOut = cart.items.filter((item) => !item.food.isAvailable);
    if (soldOut.length > 0) {
      const names = soldOut.map((item) => item.food.name).join(", ");
      return res.status(409).json({ success: false, message: `Remove unavailable meals first: ${names}` });
    }

    // 3. Work out the total from database prices (in kobo, to avoid rounding errors)
    const totalKobo = cart.items.reduce(
      (sum, item) => sum + Math.round(Number(item.food.price) * 100) * item.quantity,
      0,
    );

    // 4. A transaction: both steps happen, or neither does
    const order = await prisma.$transaction(async (tx) => {
      // Empty the cart first. If another request already did, stop here,
      // so a double click cannot create two orders.
      const removed = await tx.cartItem.deleteMany({
        where: { id: { in: cart.items.map((item) => item.id) } },
      });
      if (removed.count !== cart.items.length) {
        throw Object.assign(new Error("Cart changed"), { code: "CART_CHANGED" });
      }

      return tx.order.create({
        data: {
          userId: req.user.id,
          totalAmount: totalKobo / 100,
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

    return res.status(201).json({ success: true, message: "Order placed", data: { order } });
  } catch (error) {
    if (error.code === "CART_CHANGED") {
      return res.status(409).json({ success: false, message: "Your cart changed. Check it and try again" });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not place your order" });
  }
};

// GET /api/orders?status=PENDING&page=1&limit=10
// Needs: a token. Shows only your own orders.
export const getMyOrders = (req, res) => sendOrders(req, res, { userId: req.user.id });

// GET /api/orders/:id
// Needs: a token. Customers use this to track the status.
export const getMyOrder = async (req, res) => {
  if (!ID_PATTERN.test(req.params.id)) return badId(res);

  try {
    // Filtering by userId too means another person's order looks like it doesn't exist
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { items: true },
    });
    if (!order) return notFound(res);

    return res.json({ success: true, message: "Order retrieved", data: { order } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not get the order" });
  }
};

// GET /api/admin/orders?status=PENDING&page=1&limit=10
// Needs: admin token. Shows everyone's orders.
export const getAllOrders = (req, res) => sendOrders(req, res, {});

// PATCH /api/admin/orders/:id/status
// Needs: admin token, status
export const updateOrderStatus = async (req, res) => {
  if (!ID_PATTERN.test(req.params.id)) return badId(res);

  const status = req.body?.status;
  if (!Object.keys(NEXT_STATUS).includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Status must be one of: ${Object.keys(NEXT_STATUS).join(", ")}`,
    });
  }

  try {
    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order) return notFound(res);

    if (!NEXT_STATUS[order.status].includes(status)) {
      return res.status(409).json({
        success: false,
        message: `An order cannot move from ${order.status} to ${status}`,
      });
    }

    // Only update if nobody else changed the status in the meantime
    const result = await prisma.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status },
    });
    if (result.count === 0) {
      return res.status(409).json({ success: false, message: "The order just changed. Try again" });
    }

    return res.json({
      success: true,
      message: "Order status updated",
      data: { order: { ...order, status } },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not update the order" });
  }
};
