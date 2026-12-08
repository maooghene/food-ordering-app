import { z } from "zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// "  Mao@Mail.com " and "mao@mail.com" are the same account.
const email = z
  .string({ error: "Enter a valid email address" })
  .trim()
  .toLowerCase()
  .refine((value) => EMAIL_PATTERN.test(value), "Enter a valid email address");

export const registerSchema = {
  body: z.object({
    name: z
      .string({ error: "Name must be 2 to 100 characters" })
      .trim()
      .min(2, "Name must be 2 to 100 characters")
      .max(100, "Name must be 2 to 100 characters"),
    email,
    // bcrypt ignores anything after 72 bytes, so longer passwords are refused
    password: z
      .string({ error: "Password must be 8 to 72 characters, with a letter and a number" })
      .min(8, "Password must be 8 to 72 characters, with a letter and a number")
      .max(72, "Password must be 8 to 72 characters, with a letter and a number")
      .regex(/[A-Za-z]/, "Password must be 8 to 72 characters, with a letter and a number")
      .regex(/\d/, "Password must be 8 to 72 characters, with a letter and a number"),
  }),
};

export const loginSchema = {
  body: z.object({
    email,
    password: z.string({ error: "Password is required" }).min(1, "Password is required"),
  }),
};
