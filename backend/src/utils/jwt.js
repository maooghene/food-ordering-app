// Creating and checking login tokens. Keeping this in one file means the
// algorithm and secret are never scattered around the codebase.
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

// Pin the algorithm on both sides. Verifying with an explicit allow-list stops
// "algorithm confusion" attacks where a token claims to use a weaker algorithm.
const ALGORITHM = 'HS256';

// The token only carries the user's id (the standard "sub" claim). Role and
// other details are read fresh from the database on each request, so changing
// a user's role or deleting them takes effect immediately.
export const signToken = (userId) =>
  jwt.sign({}, env.jwt.secret, {
    subject: userId,
    expiresIn: env.jwt.expiresIn,
    algorithm: ALGORITHM,
  });

// Throws TokenExpiredError / JsonWebTokenError, which errorHandler maps to 401.
export const verifyToken = (token) =>
  jwt.verify(token, env.jwt.secret, { algorithms: [ALGORITHM] });
