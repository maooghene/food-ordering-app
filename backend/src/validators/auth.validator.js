// Rules for incoming auth requests. Zod checks the shape and cleans the data.
// Fields not listed here (for example a sneaky `role: "ADMIN"`) are stripped
// out automatically, so they never reach the service.
import { z } from 'zod';

// Trim spaces and lowercase first, so "  Mao@Mail.com " and "mao@mail.com"
// are the same account. Then check it looks like an email.
const email = z
  .string('Email is required')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  name: z
    .string('Name is required')
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  email,
  // bcrypt only uses the first 72 bytes of a password, so longer is pointless.
  password: z
    .string('Password is required')
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  email,
  password: z.string('Password is required').min(1, 'Password is required'),
});
