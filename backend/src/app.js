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
import errorHandler from "./middleware/errorHandler.js";

const app = express();

app.use(helmet()); // safe security headers
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" })); // reads form data

// API Endpoints
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API is running",
    data: { uptime: process.uptime() },
  });
});
app.use("/api/auth", authRouter);
app.use("/api/foods", foodRouter);
app.use("/api/admin", adminRouter);
app.use("/api/cart", cartRouter);
app.use("/api/orders", orderRouter);

// No route matched
app.use((req, res) => {
  res
    .status(404)
    .json({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
});

// Must be last
app.use(errorHandler);

export default app;
