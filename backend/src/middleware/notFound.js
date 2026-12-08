const ApiError = require('../utils/ApiError');

// Runs when no route matched the request. Hands a 404 to the error handler.
const notFound = (req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

module.exports = notFound;
