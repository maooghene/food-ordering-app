// Restricts a route to certain roles. Must run AFTER authenticate, which sets
// req.user.
//
// Usage: router.post('/foods', authenticate, authorize('ADMIN'), createFood);
//
// 401 means "we don't know who you are"; 403 means "we know you, but you
// are not allowed to do this".
import ApiError from '../utils/ApiError.js';

const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) {
      // Programmer mistake (authenticate missing from the route), not a client
      // error, so a plain Error makes it surface as a 500 and get logged.
      return next(new Error('authorize() was used on a route without authenticate() before it'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }
    return next();
  };

export default authorize;
