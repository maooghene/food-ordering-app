import { z } from "zod";
import { ORDER_STATUSES } from "../utils/constants.js";
import { idSchema, paginationQuery } from "./common.js";

const orderParams = z.object({ id: idSchema("Invalid order id") });

export const listOrdersSchema = {
  query: z.object({
    ...paginationQuery,
    status: z.enum(ORDER_STATUSES, { error: "Unknown order status" }).optional(),
  }),
};

export const orderIdSchema = { params: orderParams };

export const updateOrderStatusSchema = {
  params: orderParams,
  body: z.object({
    status: z.enum(ORDER_STATUSES, { error: `Status must be one of: ${ORDER_STATUSES.join(", ")}` }),
  }),
};
