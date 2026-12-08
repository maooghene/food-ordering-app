// Runs when no route matched.
import AppError from "../utils/AppError.js";

const notFound = (req, res, next) =>
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));

export default notFound;
