// Business logic for accounts. Services talk to the database and throw an
// AppError when a rule is broken. They know nothing about req or res.
import bcrypt from "bcryptjs";
import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import { createToken, verifyToken } from "../utils/token.js";
import { ROLES } from "../utils/constants.js";

// Used at login when the email does not exist, so both failures take the same
// time and nobody can guess which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

const emailTaken = () => new AppError(409, "An account with this email already exists");

export const register = async ({ name, email, password }) => {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) throw emailTaken();

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      // role is fixed here, so nobody can register themselves as ADMIN
      data: { name, email, password: hashedPassword, role: ROLES.CUSTOMER },
      // select = the only fields we get back (never the password)
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    // a new account always starts at token version 0
    return { user, token: createToken(user.id, 0) };
  } catch (error) {
    // P2002 = two requests registered the same email at the same moment
    if (error.code === "P2002") throw emailTaken();
    throw error;
  }
};

export const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !isMatch) throw new AppError(401, "Invalid email or password");

  const { id, name, role, createdAt, tokenVersion } = user;
  return { user: { id, name, email, role, createdAt }, token: createToken(id, tokenVersion) };
};

// Logs the user out everywhere: every token issued before now stops working.
export const logout = async (userId) => {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
};

// Turns a token into the logged-in user. Used by the userAuth middleware.
export const authenticate = async (token) => {
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (error) {
    throw new AppError(401, error.name === "TokenExpiredError" ? "Token has expired" : "Invalid token");
  }

  // Without an id, Prisma could not look the user up.
  if (!decoded.id) throw new AppError(401, "Invalid token");

  // Read the user fresh, so a deleted account or changed role applies at once.
  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: { id: true, name: true, email: true, role: true, createdAt: true, tokenVersion: true },
  });

  if (!user) throw new AppError(401, "The account for this token no longer exists");

  // The versions differ if the user logged out after this token was made.
  const { tokenVersion, ...safeUser } = user;
  if (decoded.tokenVersion !== tokenVersion) {
    throw new AppError(401, "You have logged out. Please log in again");
  }

  return safeUser;
};
