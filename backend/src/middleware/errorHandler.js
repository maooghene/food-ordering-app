// The one place every error ends up. Express knows it is an error handler
// because it has four arguments.
import AppError from "../utils/AppError.js";
import { sendError } from "../utils/apiResponse.js";

const errorHandler = (err, req, res, next) => {
  // Errors we threw on purpose (validation, not found, conflict...)
  if (err instanceof AppError) {
    return sendError(res, { statusCode: err.statusCode, message: err.message, errors: err.errors });
  }

  // Errors raised by Express itself
  if (err.type === "entity.parse.failed") {
    return sendError(res, { statusCode: 400, message: "Invalid JSON in request body" });
  }
  if (err.type === "entity.too.large") {
    return sendError(res, { statusCode: 413, message: "Request body is too large" });
  }

  // Anything else is a bug: details stay on the server
  console.error(err);
  return sendError(res, { statusCode: 500, message: "Internal server error" });
};

export default errorHandler;
