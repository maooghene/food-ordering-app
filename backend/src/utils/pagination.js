// Turns ?page=2&limit=10 into what Prisma needs (skip/take), and builds the
// "meta" block the client uses to draw page buttons.

export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

export const getPagination = ({ page = 1, limit = DEFAULT_LIMIT } = {}) => ({
  page,
  limit,
  skip: (page - 1) * limit,
  take: limit,
});

export const buildMeta = ({ page, limit }, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});
