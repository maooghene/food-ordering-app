// Controllers are thin: read the checked input, call a service, send the response.
import * as authService from "../services/authService.js";
import { sendSuccess } from "../utils/apiResponse.js";

// POST /api/auth/register
export const register = async (req, res) => {
  const data = await authService.register(req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: "Account created successfully", data });
};

// POST /api/auth/login
export const login = async (req, res) => {
  const data = await authService.login(req.validated.body);
  return sendSuccess(res, { message: "Login successful", data });
};

// POST /api/auth/logout  (needs a token)
export const logout = async (req, res) => {
  await authService.logout(req.user.id);
  return sendSuccess(res, { message: "Logged out successfully" });
};

// GET /api/auth/me  (needs a token)
export const getMe = async (req, res) =>
  sendSuccess(res, { message: "Profile retrieved", data: { user: req.user } });
