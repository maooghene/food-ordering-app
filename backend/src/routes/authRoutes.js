import express from "express";
import { register, login, logout, getMe } from "../controllers/authController.js";
import userAuth from "../middleware/userAuth.js";

const authRouter = express.Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/logout", userAuth, logout);
authRouter.get("/me", userAuth, getMe);

export default authRouter;
