import jwt from "jsonwebtoken";

// tokenVersion lets logout cancel tokens that were already handed out.
export const createToken = (userId, tokenVersion) =>
  jwt.sign({ id: userId, tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

export const verifyToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
