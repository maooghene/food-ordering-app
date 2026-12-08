// Only lets admins through. Always put it AFTER userAuth, which sets req.user:
//   router.post("/foods", userAuth, adminAuth, createFood);
import { sendError } from "../utils/apiResponse.js";
import { ROLES } from "../utils/constants.js";

const adminAuth = (req, res, next) => {
  if (req.user?.role !== ROLES.ADMIN) {
    return sendError(res, { statusCode: 403, message: "You do not have permission to do this" });
  }
  next();
};

export default adminAuth;
