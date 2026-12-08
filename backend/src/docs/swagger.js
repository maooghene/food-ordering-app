// Interactive API docs at /api/docs (Swagger UI). The raw OpenAPI file is at
// /api/docs.json, so it can also be imported into Postman.
import express from "express";
import swaggerUi from "swagger-ui-express";
import { ORDER_STATUSES, MAX_CART_QUANTITY } from "../utils/constants.js";

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const body = (schemaOrName) => ({
  required: true,
  content: { "application/json": { schema: typeof schemaOrName === "string" ? ref(schemaOrName) : schemaOrName } },
});
const ok = (description, data) => ({
  description,
  content: { "application/json": { schema: { type: "object", properties: { success: { type: "boolean", example: true }, message: { type: "string" }, ...(data && { data }) } } } },
});
const fail = (description) => ({ description, content: { "application/json": { schema: ref("Error") } } });

const idParam = (name, description) => ({ name, in: "path", required: true, description, schema: { type: "string", format: "uuid" } });
const pageParams = [
  { name: "page", in: "query", schema: { type: "integer", default: 1, minimum: 1 } },
  { name: "limit", in: "query", schema: { type: "integer", default: 10, minimum: 1, maximum: 50 } },
];
const statusParam = { name: "status", in: "query", schema: { type: "string", enum: ORDER_STATUSES } };
const authed = [{ bearerAuth: [] }];
const common = { 400: fail("Validation failed"), 401: fail("Missing or invalid token"), 500: fail("Server error") };
const adminOnly = { ...common, 403: fail("Admin only") };

export const spec = {
  openapi: "3.0.3",
  info: {
    title: "Food Ordering API",
    version: "1.0.0",
    description:
      "Customers browse meals, fill a cart, place orders and track their status. Admins manage meals and move orders through their stages.\n\nLog in, copy the token, click **Authorize** and paste it.",
  },
  servers: [{ url: "/", description: "This server" }],
  tags: [
    { name: "Health" }, { name: "Auth" }, { name: "Foods" }, { name: "Cart" }, { name: "Orders" }, { name: "Admin" },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas: {
      Error: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Validation failed" },
          errors: { type: "array", items: { type: "object", properties: { field: { type: "string" }, message: { type: "string" } } } },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" }, name: { type: "string" }, email: { type: "string" },
          role: { type: "string", enum: ["CUSTOMER", "ADMIN"] }, createdAt: { type: "string", format: "date-time" },
        },
      },
      Food: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" }, name: { type: "string", example: "Jollof Rice" },
          description: { type: "string", nullable: true }, price: { type: "number", example: 2500 },
          imageUrl: { type: "string", nullable: true }, isAvailable: { type: "boolean" },
        },
      },
      FoodInput: {
        type: "object", required: ["name", "price"],
        properties: {
          name: { type: "string", minLength: 2, maxLength: 100 }, price: { type: "number", example: 2500, description: "Above 0, at most 2 decimal places" },
          description: { type: "string", maxLength: 500 }, imageUrl: { type: "string", example: "https://example.com/jollof.jpg" }, isAvailable: { type: "boolean" },
        },
      },
      Cart: {
        type: "object",
        properties: {
          items: { type: "array", items: { type: "object", properties: { foodId: { type: "string" }, name: { type: "string" }, unitPrice: { type: "number" }, quantity: { type: "integer" }, subtotal: { type: "number" }, isAvailable: { type: "boolean" } } } },
          total: { type: "number" },
        },
      },
      Order: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" }, userId: { type: "string" }, totalAmount: { type: "number" },
          status: { type: "string", enum: ORDER_STATUSES }, createdAt: { type: "string", format: "date-time" },
          items: { type: "array", items: { type: "object", properties: { foodName: { type: "string" }, unitPrice: { type: "number" }, quantity: { type: "integer" } } } },
        },
      },
      Meta: { type: "object", properties: { page: { type: "integer" }, limit: { type: "integer" }, total: { type: "integer" }, totalPages: { type: "integer" } } },
      Credentials: {
        type: "object", required: ["email", "password"],
        properties: { email: { type: "string", example: "mao@example.com" }, password: { type: "string", example: "Passw0rdOK" } },
      },
    },
  },
  paths: {
    "/api/health": { get: { tags: ["Health"], summary: "Check the API is running", responses: { 200: ok("API is running") } } },

    "/api/auth/register": {
      post: {
        tags: ["Auth"], summary: "Create a customer account",
        requestBody: body({ type: "object", required: ["name", "email", "password"], properties: { name: { type: "string", example: "Mao" }, email: { type: "string", example: "mao@example.com" }, password: { type: "string", description: "8-72 characters with a letter and a number", example: "Passw0rdOK" } } }),
        responses: { 201: ok("Account created", { type: "object", properties: { user: ref("User"), token: { type: "string" } } }), 400: fail("Validation failed"), 409: fail("Email already registered"), 429: fail("Too many attempts") },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"], summary: "Log in and get a token", requestBody: body("Credentials"),
        responses: { 200: ok("Login successful", { type: "object", properties: { user: ref("User"), token: { type: "string" } } }), 400: fail("Validation failed"), 401: fail("Invalid email or password"), 429: fail("Too many attempts") },
      },
    },
    "/api/auth/me": { get: { tags: ["Auth"], summary: "Get the logged-in user", security: authed, responses: { 200: ok("Profile retrieved", { type: "object", properties: { user: ref("User") } }), 401: common[401] } } },
    "/api/auth/logout": { post: { tags: ["Auth"], summary: "Log out on every device", security: authed, responses: { 200: ok("Logged out"), 401: common[401] } } },

    "/api/foods": {
      get: {
        tags: ["Foods"], summary: "List available meals",
        parameters: [
          { name: "search", in: "query", description: "Part of the meal name", schema: { type: "string" } },
          { name: "minPrice", in: "query", schema: { type: "number" } },
          { name: "maxPrice", in: "query", schema: { type: "number" } },
          ...pageParams,
        ],
        responses: { 200: { ...ok("Meals retrieved", { type: "object", properties: { foods: { type: "array", items: ref("Food") } } }) }, 400: common[400] },
      },
    },
    "/api/foods/{id}": {
      get: { tags: ["Foods"], summary: "Get one meal", parameters: [idParam("id", "Meal id")], responses: { 200: ok("Meal retrieved", { type: "object", properties: { food: ref("Food") } }), 400: common[400], 404: fail("Meal not found") } },
    },

    "/api/cart": {
      get: { tags: ["Cart"], summary: "View your cart", security: authed, responses: { 200: ok("Cart retrieved", ref("Cart")), 401: common[401] } },
      post: {
        tags: ["Cart"], summary: "Add a meal (adds to the quantity if already there)", security: authed,
        requestBody: body({ type: "object", required: ["foodId"], properties: { foodId: { type: "string", format: "uuid" }, quantity: { type: "integer", minimum: 1, maximum: MAX_CART_QUANTITY, default: 1 } } }),
        responses: { 201: ok("Meal added", ref("Cart")), 400: common[400], 401: common[401], 404: fail("Meal not found"), 409: fail("Meal not available") },
      },
    },
    "/api/cart/{foodId}": {
      put: {
        tags: ["Cart"], summary: "Set the quantity of a meal", security: authed, parameters: [idParam("foodId", "Meal id")],
        requestBody: body({ type: "object", required: ["quantity"], properties: { quantity: { type: "integer", minimum: 1, maximum: MAX_CART_QUANTITY } } }),
        responses: { 200: ok("Cart updated", ref("Cart")), 400: common[400], 401: common[401], 404: fail("Not in your cart") },
      },
      delete: { tags: ["Cart"], summary: "Remove a meal", security: authed, parameters: [idParam("foodId", "Meal id")], responses: { 200: ok("Meal removed", ref("Cart")), 400: common[400], 401: common[401], 404: fail("Not in your cart") } },
    },

    "/api/orders": {
      post: { tags: ["Orders"], summary: "Place an order from your cart", security: authed, responses: { 201: ok("Order placed", { type: "object", properties: { order: ref("Order") } }), 400: fail("Cart is empty"), 401: common[401], 409: fail("A meal is unavailable or the cart changed") } },
      get: { tags: ["Orders"], summary: "List your orders", security: authed, parameters: [statusParam, ...pageParams], responses: { 200: ok("Orders retrieved", { type: "object", properties: { orders: { type: "array", items: ref("Order") } } }), 400: common[400], 401: common[401] } },
    },
    "/api/orders/{id}": {
      get: { tags: ["Orders"], summary: "Track one of your orders", security: authed, parameters: [idParam("id", "Order id")], responses: { 200: ok("Order retrieved", { type: "object", properties: { order: ref("Order") } }), 400: common[400], 401: common[401], 404: fail("Order not found") } },
    },

    "/api/admin/foods": {
      post: { tags: ["Admin"], summary: "Create a meal", security: authed, requestBody: body("FoodInput"), responses: { 201: ok("Meal created", { type: "object", properties: { food: ref("Food") } }), ...adminOnly } },
    },
    "/api/admin/foods/{id}": {
      put: { tags: ["Admin"], summary: "Update a meal (send only the fields to change)", security: authed, parameters: [idParam("id", "Meal id")], requestBody: body("FoodInput"), responses: { 200: ok("Meal updated", { type: "object", properties: { food: ref("Food") } }), ...adminOnly, 404: fail("Meal not found") } },
      delete: { tags: ["Admin"], summary: "Delete a meal (past orders keep their copy)", security: authed, parameters: [idParam("id", "Meal id")], responses: { 200: ok("Meal deleted"), ...adminOnly, 404: fail("Meal not found") } },
    },
    "/api/admin/orders": {
      get: { tags: ["Admin"], summary: "List everyone's orders", security: authed, parameters: [statusParam, ...pageParams], responses: { 200: ok("Orders retrieved", { type: "object", properties: { orders: { type: "array", items: ref("Order") } } }), ...adminOnly } },
    },
    "/api/admin/orders/{id}/status": {
      patch: {
        tags: ["Admin"], summary: "Move an order to its next status", description: "PENDING → CONFIRMED → PREPARING → READY → COMPLETED. CANCELLED is allowed until READY.",
        security: authed, parameters: [idParam("id", "Order id")],
        requestBody: body({ type: "object", required: ["status"], properties: { status: { type: "string", enum: ORDER_STATUSES } } }),
        responses: { 200: ok("Status updated", { type: "object", properties: { order: ref("Order") } }), ...adminOnly, 404: fail("Order not found"), 409: fail("That move is not allowed") },
      },
    },
  },
};

const docsRouter = express.Router();
docsRouter.get("/json", (req, res) => res.json(spec));
docsRouter.use("/", swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: "Food Ordering API" }));

export default docsRouter;
