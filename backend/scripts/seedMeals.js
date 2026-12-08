// Adds sample meals so the API has something to show in a demo.
// Safe to run more than once: meals that already exist (same name) are skipped.
//
//   npm run seed:meals
import { fileURLToPath } from "node:url";

export const SAMPLE_MEALS = [
  { name: "Jollof Rice", description: "Smoky party jollof rice with fried plantain", price: 2500 },
  { name: "Fried Rice & Chicken", description: "Vegetable fried rice with a grilled chicken thigh", price: 3200 },
  { name: "Pounded Yam & Egusi", description: "Pounded yam with egusi soup and assorted meat", price: 3800 },
  { name: "Amala & Ewedu", description: "Amala with ewedu, gbegiri and stew", price: 2800 },
  { name: "Suya Platter", description: "Spicy beef suya with onions, tomatoes and yaji", price: 2000.5 },
  { name: "Moi Moi", description: "Steamed bean pudding with egg", price: 800 },
  { name: "Chapman", description: "Chilled Nigerian fruit punch, 500ml", price: 1200, isAvailable: true },
  { name: "Ofada Rice & Sauce", description: "Ofada rice with ayamase sauce", price: 3500, isAvailable: false }, // shows a sold-out meal
];

// Takes the Prisma client as an argument, so it can be tested without a database.
export const seedMeals = async (prisma, meals = SAMPLE_MEALS) => {
  const existing = new Set((await prisma.food.findMany({ select: { name: true } })).map((food) => food.name));
  const toCreate = meals.filter((meal) => !existing.has(meal.name));

  for (const meal of toCreate) {
    await prisma.food.create({ data: meal });
  }

  return { created: toCreate.length, skipped: meals.length - toCreate.length };
};

// Runs only when started from the command line (not when imported by a test).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await import("dotenv/config");
  const { default: prisma } = await import("../src/config/prisma.js");

  const { created, skipped } = await seedMeals(prisma);
  console.log(`Meals added: ${created}, already there: ${skipped}`);
  await prisma.$disconnect();
}
