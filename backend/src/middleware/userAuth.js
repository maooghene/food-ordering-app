// Only lets logged-in users through.
// Expects the header:  Authorization: Bearer <token>
import * as authService from "../services/authService.js";
import AppError from "../utils/AppError.js";

const userAuth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next(new AppError(401, "Authentication token is missing"));
  }

  try {
    req.user = await authService.authenticate(header.slice(7).trim());
    next();
  } catch (error) {
    // AppErrors (401s) pass through; anything else is a server problem
    next(error);
  }
};

export default userAuth;
