// Slows down abuse. Login and register get a much stricter limit, because they
// are the ones attackers use to guess passwords.
import rateLimit from "express-rate-limit";
import { sendError } from "../utils/apiResponse.js";

const build = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-7", // sends RateLimit headers
    legacyHeaders: false,
    // tests send many requests; they should never hit the limit
    skip: () => process.env.NODE_ENV === "test",
    handler: (req, res) => sendError(res, { statusCode: 429, message }),
  });

export const apiLimiter = build(15, 300, "Too many requests. Please try again later");
export const authLimiter = build(15, 20, "Too many login attempts. Please try again in 15 minutes");
