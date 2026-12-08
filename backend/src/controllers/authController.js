import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Used at login when the email does not exist, so both failures take the same
// time and nobody can guess which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

// "  Mao@Mail.com " and "mao@mail.com" are the same account.
const cleanEmail = (email) => (typeof email === "string" ? email.trim().toLowerCase() : "");

// tokenVersion lets logout cancel tokens that were already handed out.
const createToken = (userId, tokenVersion) =>
  jwt.sign({ id: userId, tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

// POST /api/auth/register
// Needs: name, email, password
export const register = async (req, res) => {
  const { name, password } = req.body || {};
  const email = cleanEmail(req.body?.email);
  const cleanName = typeof name === "string" ? name.trim() : "";

  // 1. Check the input
  const errors = [];

  if (cleanName.length < 2 || cleanName.length > 100) {
    errors.push({ field: "name", message: "Name must be 2 to 100 characters" });
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.push({ field: "email", message: "Enter a valid email address" });
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 72 || // bcrypt ignores anything after 72 bytes
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    errors.push({
      field: "password",
      message: "Password must be 8 to 72 characters, with a letter and a number",
    });
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: "Validation failed", errors });
  }

  const alreadyExists = { success: false, message: "An account with this email already exists" };

  try {
    // 2. The email must not be taken
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json(alreadyExists);
    }

    // 3. Hash the password and save the user
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      // role is fixed here, so nobody can register themselves as ADMIN
      data: { name: cleanName, email, password: hashedPassword, role: "CUSTOMER" },
      // select = the only fields we get back (never the password)
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    // 4. Send back the user and a token
    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      // a new account always starts at version 0
      data: { user, token: createToken(user.id, 0) },
    });
  } catch (error) {
    // P2002 = two requests registered the same email at the same moment
    if (error.code === "P2002") {
      return res.status(409).json(alreadyExists);
    }
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not create account" });
  }
};

// POST /api/auth/login
// Needs: email, password
export const login = async (req, res) => {
  const email = cleanEmail(req.body?.email);
  const password = req.body?.password;

  // 1. Check the input
  const errors = [];
  if (!EMAIL_PATTERN.test(email)) {
    errors.push({ field: "email", message: "Enter a valid email address" });
  }
  if (typeof password !== "string" || password === "") {
    errors.push({ field: "password", message: "Password is required" });
  }
  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: "Validation failed", errors });
  }

  try {
    // 2. Find the user and compare passwords
    const user = await prisma.user.findUnique({ where: { email } });
    const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    if (!user || !isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    // 3. Send back the user (without the password) and a token
    const { id, name, role, createdAt, tokenVersion } = user;

    return res.json({
      success: true,
      message: "Login successful",
      data: { user: { id, name, email, role, createdAt }, token: createToken(id, tokenVersion) },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not log in" });
  }
};

// POST /api/auth/logout
// Needs: a token (userAuth checks it and sets req.user)
// Logs the user out everywhere: every token issued before now stops working.
export const logout = async (req, res) => {
  try {
    await prisma.user.update({
      where: { id: req.user.id },
      data: { tokenVersion: { increment: 1 } },
    });

    return res.json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not log out" });
  }
};

// GET /api/auth/me
// Needs: a token (userAuth checks it and sets req.user)
export const getMe = (req, res) => {
  res.json({ success: true, message: "Profile retrieved", data: { user: req.user } });
};
