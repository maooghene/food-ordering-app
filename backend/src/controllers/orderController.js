import * as orderService from "../services/orderService.js";
import { sendSuccess } from "../utils/apiResponse.js";

// POST /api/orders  (no body; uses the cart)
export const placeOrder = async (req, res) => {
  const order = await orderService.placeOrder(req.user.id);
  return sendSuccess(res, { statusCode: 201, message: "Order placed", data: { order } });
};

// GET /api/orders?status=&page=&limit=  (only your own orders)
export const getMyOrders = async (req, res) => {
  const { orders, meta } = await orderService.listOrders({ userId: req.user.id }, req.validated.query);
  return sendSuccess(res, { message: "Orders retrieved", data: { orders }, meta });
};

// GET /api/orders/:id
export const getMyOrder = async (req, res) => {
  const order = await orderService.getUserOrder(req.user.id, req.validated.params.id);
  return sendSuccess(res, { message: "Order retrieved", data: { order } });
};

// GET /api/admin/orders  (everyone's orders)
export const getAllOrders = async (req, res) => {
  const { orders, meta } = await orderService.listOrders({}, req.validated.query);
  return sendSuccess(res, { message: "Orders retrieved", data: { orders }, meta });
};

// PATCH /api/admin/orders/:id/status
export const updateOrderStatus = async (req, res) => {
  const order = await orderService.updateOrderStatus(req.validated.params.id, req.validated.body.status);
  return sendSuccess(res, { message: "Order status updated", data: { order } });
};
