// The database connection (like config/mongodb.js in mern-auth).
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export default prisma;
