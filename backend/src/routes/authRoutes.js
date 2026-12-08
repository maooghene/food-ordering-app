import express from "express";
import { register, login, logout, getMe } from "../controllers/authController.js";
import userAuth from "../middleware/userAuth.js";
import validate from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { registerSchema, loginSchema } from "../validations/authValidation.js";
import asyncHandler from "../utils/asyncHandler.js";

const authRouter = express.Router();

authRouter.post("/register", authLimiter, validate(registerSchema), asyncHandler(register));
authRouter.post("/login", authLimiter, validate(loginSchema), asyncHandler(login));
authRouter.post("/logout", userAuth, asyncHandler(logout));
authRouter.get("/me", userAuth, asyncHandler(getMe));

export default authRouter;
