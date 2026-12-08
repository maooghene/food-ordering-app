// A tiny in-memory stand-in for the Prisma client, so tests run fast and never
// touch a real database. It only supports the calls our code makes, and it
// honours `select` so tests would catch a password hash leaking into a response.
export function createFakePrisma() {
  const users = [];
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
