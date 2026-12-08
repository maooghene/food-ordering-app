// Sets up Express. It is separate from server.js so that tests can use the app
// without starting a real server.
import express from "express";
import cors from "cors";
import helmet from "helmet";

import authRouter from "./routes/authRoutes.js";
import foodRouter from "./routes/foodRoutes.js";
import adminRouter from "./routes/adminRoutes.js";
import cartRouter from "./routes/cartRoutes.js";
import orderRouter from "./routes/orderRoutes.js";
import docsRouter from "./docs/swagger.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import { sendSuccess } from "./utils/apiResponse.js";

const app = express();

// Render (and most hosts) sit behind a proxy. Without this, every visitor
// would look like the same IP address to the rate limiter.
app.set("trust proxy", 1);

// Swagger UI needs inline scripts, so the docs are mounted before helmet's
// strict content security policy is applied to the API.
app.use("/api/docs", docsRouter);

app.use(helmet()); // safe security headers
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" })); // reads form data
app.use("/api", apiLimiter);

// API Endpoints
app.get("/api/health", (req, res) =>
  sendSuccess(res, { message: "API is running", data: { uptime: process.uptime() } }),
);
app.use("/api/auth", authRouter);
app.use("/api/foods", foodRouter);
app.use("/api/admin", adminRouter);
app.use("/api/cart", cartRouter);
app.use("/api/orders", orderRouter);

app.use(notFound);

// Must be last
app.use(errorHandler);

export default app;
