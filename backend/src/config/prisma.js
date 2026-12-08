// One shared Prisma client for the whole app. Creating a new client per request
// would open a new database connection each time and exhaust the connection pool.
// env.js is imported first so DATABASE_URL is loaded from .env before Prisma reads it.
import { PrismaClient } from '@prisma/client';
import env from './env.js';

const prisma = new PrismaClient({
  log: env.isDevelopment ? ['warn', 'error'] : ['error'],
});

export default prisma;
