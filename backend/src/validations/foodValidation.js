import { z } from "zod";
import { idSchema, loose, paginationQuery } from "./common.js";

// Form data (x-www-form-urlencoded) sends everything as text, so "2500" and
// "false" are accepted as well as 2500 and false.

const name = z
  .string({ error: "Name must be 2 to 100 characters" })
  .trim()
  .min(2, "Name must be 2 to 100 characters")
  .max(100, "Name must be 2 to 100 characters");

// digits with at most 2 decimal places, matching Decimal(10, 2) in the schema
const PRICE_MESSAGE = "Price must be a number above 0, with at most 2 decimal places";
const price = loose()
  .transform((value) => (typeof value === "number" || typeof value === "string" ? String(value).trim() : ""))
  .refine((text) => /^\d{1,8}(\.\d{1,2})?$/.test(text) && Number(text) > 0, PRICE_MESSAGE)
  .transform(Number);

// An empty string clears the description
const description = z
  .string({ error: "Description must be text of at most 500 characters" })
  .trim()
  .max(500, "Description must be text of at most 500 characters")
  .transform((text) => text || null);

const imageUrl = z
  .string({ error: "Image URL must start with http:// or https://" })
  .trim()
  .refine((text) => text === "" || /^https?:\/\/\S+$/.test(text), "Image URL must start with http:// or https://")
  .transform((text) => text || null);

const isAvailable = loose()
  .refine((value) => [true, false, "true", "false"].includes(value), "isAvailable must be true or false")
  .transform((value) => String(value) === "true");

const mealParams = z.object({ id: idSchema("Invalid meal id") });

// A price filter is optional. "" counts as not sent.
const priceFilter = (field) =>
  loose()
    .transform((value) => (value === undefined || value === "" ? undefined : Number(value)))
    .refine((number) => number === undefined || (Number.isFinite(number) && number >= 0), `${field} must be a number`);

export const listFoodsSchema = {
  query: z.object({
    ...paginationQuery,
    search: loose()
      .transform((value) => (typeof value === "string" && value.trim() ? value.trim() : undefined)),
    minPrice: priceFilter("minPrice"),
    maxPrice: priceFilter("maxPrice"),
  }),
};

export const foodIdSchema = { params: mealParams };

export const createFoodSchema = {
  body: z.object({
    name,
    price,
    description: description.optional(),
    imageUrl: imageUrl.optional(),
    isAvailable: isAvailable.optional(),
  }),
};

export const updateFoodSchema = {
  params: mealParams,
  body: z
    .object({
      name: name.optional(),
      price: price.optional(),
      description: description.optional(),
      imageUrl: imageUrl.optional(),
      isAvailable: isAvailable.optional(),
    })
    .refine((body) => Object.keys(body).length > 0, "Send at least one field to update"),
};
