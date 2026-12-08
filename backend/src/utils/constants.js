// Fixed values used in more than one place.

export const MAX_CART_QUANTITY = 20; // the most of one meal a cart can hold

export const ROLES = { CUSTOMER: "CUSTOMER", ADMIN: "ADMIN" };

// Which status an order may move to next. An empty list means it is finished.
export const ORDER_TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const ORDER_STATUSES = Object.keys(ORDER_TRANSITIONS);
