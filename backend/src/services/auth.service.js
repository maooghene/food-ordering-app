// Business rules for accounts. Services know nothing about HTTP (no req/res):
// they take plain data, talk to the database, and throw ApiError when a rule
// is broken. That keeps them easy to test and reuse.
import bcrypt from 'bcryptjs';
import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import { signToken } from '../utils/jwt.js';
import { publicUserSelect } from '../utils/userSelect.js';

// Cost factor: each +1 doubles the hashing time. 10 is the common default and
// keeps a login fast for users while making password guessing slow.
const SALT_ROUNDS = 10;

// Used when the email doesn't exist, so login still does a full bcrypt compare.
// Without it, "unknown email" would answer faster than "wrong password" and
// attackers could use that timing difference to discover which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', SALT_ROUNDS);

export const register = async ({ name, email, password }) => {
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    // The role is set here, never taken from the request. Everyone who
    // registers is a CUSTOMER; admins are created separately by a seed script.
    data: { name, email, password: hashedPassword, role: 'CUSTOMER' },
    select: publicUserSelect,
  });

  return { user, token: signToken(user.id) };
};

export const login = async ({ email, password }) => {
  const found = await prisma.user.findUnique({
    where: { email },
    select: { ...publicUserSelect, password: true },
  });

  const passwordMatches = await bcrypt.compare(password, found ? found.password : DUMMY_HASH);

  // Same message for "no such email" and "wrong password" so the response
  // doesn't tell an attacker which emails are registered.
  if (!found || !passwordMatches) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const { password: _hash, ...user } = found;
  return { user, token: signToken(user.id) };
};
