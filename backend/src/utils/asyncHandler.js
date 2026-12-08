// Express 5 already forwards errors from async handlers, but wrapping keeps the
// intent obvious and works the same in tests that call controllers directly.
// Any error thrown inside goes to the errorHandler middleware.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
