// Only lets admins through. Always put it AFTER userAuth, which sets req.user:
//   router.post("/foods", userAuth, adminAuth, createFood);
const adminAuth = (req, res, next) => {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ success: false, message: "You do not have permission to do this" });
  }
  next();
};

export default adminAuth;
