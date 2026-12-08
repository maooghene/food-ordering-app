// Creates (or promotes) an admin account. Registration always makes CUSTOMERs,
// so this is the only way to get an admin.
//
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='Str0ngPassw0rd' ADMIN_NAME='Mao' npm run seed:admin
import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../src/config/prisma.js";

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "Admin" } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) first.");
  process.exit(1);
}

const email = ADMIN_EMAIL.trim().toLowerCase();
const password = await bcrypt.hash(ADMIN_PASSWORD, 10);

const user = await prisma.user.upsert({
  where: { email },
  update: { role: "ADMIN", password },
  create: { name: ADMIN_NAME, email, password, role: "ADMIN" },
  select: { id: true, email: true, role: true },
});

console.log("Admin ready:", user);
await prisma.$disconnect();
