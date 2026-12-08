// Only lets logged-in users through.
// Expects the header:  Authorization: Bearer <token>
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";

const userAuth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Authentication token is missing" });
  }

  let decoded;
  try {
    decoded = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch (error) {
    const message = error.name === "TokenExpiredError" ? "Token has expired" : "Invalid token";
    return res.status(401).json({ success: false, message });
  }

  // Without an id, Prisma could not look the user up.
  if (!decoded.id) {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }

  try {
    // Read the user fresh, so a deleted account or changed role applies at once.
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, createdAt: true, tokenVersion: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: "The account for this token no longer exists" });
    }

    // The versions differ if the user logged out after this token was made.
    const { tokenVersion, ...safeUser } = user;
    if (decoded.tokenVersion !== tokenVersion) {
      return res.status(401).json({ success: false, message: "You have logged out. Please log in again" });
    }

    req.user = safeUser;
    next();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not check your login" });
  }
};

export default userAuth;
