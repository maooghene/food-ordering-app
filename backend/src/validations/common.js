// Small building blocks shared by the other validation files.
import { z } from "zod";
import { DEFAULT_LIMIT, MAX_LIMIT } from "../utils/pagination.js";

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Zod 4 treats a missing key as an error for z.any(). This accepts anything,
// including "not sent" (undefined), so our own rules below can decide.
export const loose = () => z.preprocess((value) => value, z.any());

// A URL parameter that must be an id, with its own error message.
export const idSchema = (message) => z.string({ error: message }).regex(UUID_PATTERN, message);

// ?page=2&limit=10. Bad or missing values fall back to safe ones instead of
// failing the request: the page is at least 1, the limit is between 1 and 50.
const clampedInt = (fallback, min, max) =>
  loose().transform((value) => {
    const number = parseInt(value, 10) || fallback;
    return Math.min(Math.max(number, min), max);
  });

export const paginationQuery = {
  page: clampedInt(1, 1, 100000),
  limit: clampedInt(DEFAULT_LIMIT, 1, MAX_LIMIT),
};
