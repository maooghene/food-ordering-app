// A tiny in-memory stand-in for the Prisma client, so tests run fast and never
// touch a real database. It only supports the calls our code makes, and it
// honours `select` so tests would catch a password hash leaking into a response.
import { randomUUID } from 'node:crypto';

export function createFakePrisma() {
  const users = [];
  const foods = [];
  const carts = [];
  const cartItems = [];
  const orders = [];

  const matchesOrder = (row, where) => Object.entries(where).every(([key, value]) => row[key] === value);

  const findItem = ({ cartId_foodId: key }) =>
    cartItems.find((i) => i.cartId === key.cartId && i.foodId === key.foodId);

  const existingItem = (where) => {
    const item = findItem(where);
    if (!item) throw Object.assign(new Error('not found'), { code: 'P2025' });
    return item;
  };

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
    _carts: carts,
    _cartItems: cartItems,
    _orders: orders,

    // The fake does not roll back; it just runs the steps.
    async $transaction(steps) {
      return steps(this);
    },

    order: {
      create: async ({ data }) => {
        const { items, ...fields } = data;
        const row = { id: randomUUID(), status: 'PENDING', createdAt: new Date(), ...fields, items: items.create };
        orders.push(row);
        return { ...row };
      },
      findMany: async ({ where, skip = 0, take }) =>
        orders.filter((o) => matchesOrder(o, where)).slice(skip, skip + take),
      count: async ({ where }) => orders.filter((o) => matchesOrder(o, where)).length,
      findFirst: async ({ where }) => orders.find((o) => matchesOrder(o, where)) ?? null,
      findUnique: async ({ where }) => orders.find((o) => o.id === where.id) ?? null,
      updateMany: async ({ where, data }) => {
        const found = orders.filter((o) => matchesOrder(o, where));
        found.forEach((o) => Object.assign(o, data));
        return { count: found.length };
      },
    },

    cart: {
      findUnique: async ({ where, include }) => {
        const cart = carts.find((c) => c.userId === where.userId);
        if (!cart) return null;
        if (!include) return { ...cart };
        const items = cartItems
          .filter((i) => i.cartId === cart.id)
          .map((i) => ({ ...i, food: foods.find((f) => f.id === i.foodId) }));
        return { ...cart, items };
      },
      upsert: async ({ where, create }) => {
        let cart = carts.find((c) => c.userId === where.userId);
        if (!cart) carts.push((cart = { id: randomUUID(), ...create }));
        return { ...cart };
      },
    },

    cartItem: {
      findUnique: async ({ where }) => findItem(where) ?? null,
      upsert: async ({ where, update, create }) => {
        const item = findItem(where);
        if (item) return Object.assign(item, update);
        cartItems.push({ id: randomUUID(), ...create });
        return create;
      },
      update: async ({ where, data }) => Object.assign(existingItem(where), data),
      delete: async ({ where }) => cartItems.splice(cartItems.indexOf(existingItem(where)), 1)[0],
      deleteMany: async ({ where }) => {
        const before = cartItems.length;
        const kept = cartItems.filter((i) => !where.id.in.includes(i.id));
        cartItems.splice(0, before, ...kept);
        return { count: before - kept.length };
      },
    },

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
