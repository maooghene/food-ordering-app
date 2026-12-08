// Protects a route: only requests with a valid login token get through.
// Expects the header:  Authorization: Bearer <token>
import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import { verifyToken } from '../utils/jwt.js';
import { publicUserSelect } from '../utils/userSelect.js';

const authenticate = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Authentication token is missing');
  }

  // Throws if the token is forged, malformed or expired; errorHandler turns
  // that into a 401.
  const payload = verifyToken(header.slice('Bearer '.length).trim());

  // Load the user fresh from the database. A valid token for a user who has
  // since been deleted must stop working, and the role must be current.
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: publicUserSelect,
  });
  if (!user) {
    throw ApiError.unauthorized('The account for this token no longer exists');
  }

  req.user = user;
  next();
};

export default authenticate;
