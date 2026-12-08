import prisma from "../config/prisma.js";

const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Checks the fields of a meal. Used by both create and update.
// isUpdate = true means only the fields that were sent are checked.
// Form data (x-www-form-urlencoded) sends everything as text, so "2500" and
// "false" are accepted as well as 2500 and false.
const checkFood = (body = {}, isUpdate = false) => {
  const { name, description, price, imageUrl, isAvailable } = body;
  const data = {};
  const errors = [];
  const fail = (field, message) => errors.push({ field, message });

  if (!isUpdate || name !== undefined) {
    const value = typeof name === "string" ? name.trim() : "";
    if (value.length < 2 || value.length > 100) fail("name", "Name must be 2 to 100 characters");
    else data.name = value;
  }

  if (!isUpdate || price !== undefined) {
    // digits with at most 2 decimal places, matching Decimal(10, 2) in the schema
    const text = typeof price === "number" || typeof price === "string" ? String(price).trim() : "";
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(text) || Number(text) <= 0) {
      fail("price", "Price must be a number above 0, with at most 2 decimal places");
    } else data.price = Number(text);
  }

  if (description !== undefined) {
    if (typeof description !== "string" || description.trim().length > 500) {
      fail("description", "Description must be text of at most 500 characters");
    } else data.description = description.trim() || null;
  }

  if (imageUrl !== undefined) {
    const value = typeof imageUrl === "string" ? imageUrl.trim() : null;
    if (value === null || (value !== "" && !/^https?:\/\/\S+$/.test(value))) {
      fail("imageUrl", "Image URL must start with http:// or https://");
    } else data.imageUrl = value || null;
  }

  if (isAvailable !== undefined) {
    if (![true, false, "true", "false"].includes(isAvailable)) {
      fail("isAvailable", "isAvailable must be true or false");
    } else data.isAvailable = String(isAvailable) === "true";
  }

  return { data, errors };
};

const invalid = (res, errors) =>
  res.status(400).json({ success: false, message: "Validation failed", errors });

const notFound = (res) => res.status(404).json({ success: false, message: "Meal not found" });

const badId = (res) => res.status(400).json({ success: false, message: "Invalid meal id" });

// GET /api/foods?search=rice&minPrice=500&maxPrice=3000&page=1&limit=10
// Needs: nothing. Every query value is optional.
// Only meals that are available are listed.
export const getFoods = async (req, res) => {
  const { search, minPrice, maxPrice } = req.query;

  // 1. Page numbers: fall back to safe values
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 100000);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

  // 2. Build the filter
  const where = { isAvailable: true };

  if (typeof search === "string" && search.trim()) {
    where.name = { contains: search.trim(), mode: "insensitive" };
  }

  const price = {};
  for (const [key, value, operator] of [["minPrice", minPrice, "gte"], ["maxPrice", maxPrice, "lte"]]) {
    if (value === undefined || value === "") continue;
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) {
      return invalid(res, [{ field: key, message: `${key} must be a number` }]);
    }
    price[operator] = number;
  }
  if (Object.keys(price).length > 0) where.price = price;

  try {
    // 3. Get one page of meals, and the total count for the page information
    const [foods, total] = await Promise.all([
      prisma.food.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
      prisma.food.count({ where }),
    ]);

    return res.json({
      success: true,
      message: "Meals retrieved",
      data: { foods },
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not get meals" });
  }
};

// GET /api/foods/:id
// Needs: the meal id in the URL
export const getFood = async (req, res) => {
  if (!ID_PATTERN.test(req.params.id)) return badId(res);

  try {
    const food = await prisma.food.findUnique({ where: { id: req.params.id } });
    if (!food) return notFound(res);

    return res.json({ success: true, message: "Meal retrieved", data: { food } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not get the meal" });
  }
};

// POST /api/admin/foods
// Needs: admin token, name, price. Optional: description, imageUrl, isAvailable
export const createFood = async (req, res) => {
  const { data, errors } = checkFood(req.body);
  if (errors.length > 0) return invalid(res, errors);

  try {
    const food = await prisma.food.create({ data });

    return res.status(201).json({ success: true, message: "Meal created", data: { food } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not create the meal" });
  }
};

// PUT /api/admin/foods/:id
// Needs: admin token, and at least one field to change
export const updateFood = async (req, res) => {
  if (!ID_PATTERN.test(req.params.id)) return badId(res);

  const { data, errors } = checkFood(req.body, true);
  if (errors.length > 0) return invalid(res, errors);
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ success: false, message: "Send at least one field to update" });
  }

  try {
    const food = await prisma.food.update({ where: { id: req.params.id }, data });

    return res.json({ success: true, message: "Meal updated", data: { food } });
  } catch (error) {
    if (error.code === "P2025") return notFound(res); // no meal with that id
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not update the meal" });
  }
};

// DELETE /api/admin/foods/:id
// Needs: admin token
// Past orders are safe: they keep their own copy of the meal name and price.
export const deleteFood = async (req, res) => {
  if (!ID_PATTERN.test(req.params.id)) return badId(res);

  try {
    await prisma.food.delete({ where: { id: req.params.id } });

    return res.json({ success: true, message: "Meal deleted", data: null });
  } catch (error) {
    if (error.code === "P2025") return notFound(res);
    console.error(error);
    return res.status(500).json({ success: false, message: "Could not delete the meal" });
  }
};
