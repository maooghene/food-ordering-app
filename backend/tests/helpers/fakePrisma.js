// A tiny in-memory stand-in for the Prisma client, so tests run fast and never
// touch a real database. It only supports the calls our code makes, and it
// honours `select` so tests would catch a password hash leaking into a response.
import { randomUUID } from 'node:crypto';

export function createFakePrisma() {
  const users = [];
  const foods = [];

  // The filters used by GET /api/foods
  const matches = (row, where = {}) =>
    (where.isAvailable === undefined || row.isAvailable === where.isAvailable) &&
    (!where.name || row.name.toLowerCase().includes(where.name.contains.toLowerCase())) &&
    (where.price?.gte === undefined || row.price >= where.price.gte) &&
    (where.price?.lte === undefined || row.price <= where.price.lte);

  // Real Prisma throws this code when updating or deleting a missing row
  const indexOfFood = (id) => {
    const index = foods.findIndex((f) => f.id === id);
    if (index === -1) throw Object.assign(new Error('not found'), { code: 'P2025' });
    return index;
  };
  let counter = 0;

  const pick = (row, select) => {
    if (!select) return { ...row };
    return Object.fromEntries(
      Object.keys(select)
        .filter((key) => select[key])
        .map((key) => [key, row[key]]),
    );
  };

  return {
    // Exposed so tests can inspect what was really stored.
    _users: users,
    _foods: foods,

    food: {
      findMany: async ({ where, skip = 0, take }) =>
        foods.filter((f) => matches(f, where)).slice(skip, skip + take),
      count: async ({ where }) => foods.filter((f) => matches(f, where)).length,
      findUnique: async ({ where }) => foods.find((f) => f.id === where.id) ?? null,
      create: async ({ data }) => {
        const row = { id: randomUUID(), isAvailable: true, createdAt: new Date(), ...data };
        foods.push(row);
        return { ...row };
      },
      update: async ({ where, data }) => ({ ...Object.assign(foods[indexOfFood(where.id)], data) }),
      delete: async ({ where }) => foods.splice(indexOfFood(where.id), 1)[0],
    },

    user: {
      findUnique: async ({ where, select }) => {
        const row = users.find(
          (u) =>
            (where.id !== undefined && u.id === where.id) ||
            (where.email !== undefined && u.email === where.email),
        );
        return row ? pick(row, select) : null;
      },

      create: async ({ data, select }) => {
        const row = {
          id: `user-${++counter}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          tokenVersion: 0, // same default as the schema
          ...data,
        };
        users.push(row);
        return pick(row, select);
      },

      // Only supports what logout needs.
      update: async ({ where, data }) => {
        const row = users.find((u) => u.id === where.id);
        row.tokenVersion += data.tokenVersion.increment;
        return { ...row };
      },
    },
  };
}
