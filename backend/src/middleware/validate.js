// Checks the request BEFORE it reaches the controller.
//
//   router.post("/", validate(createFoodSchema), createFood);
//
// A schema can have any of: body, params, query (each one a Zod schema).
// Clean values (trimmed, converted, unknown fields removed) are put in
// req.validated, so controllers never touch the raw req.body.
import AppError from "../utils/AppError.js";

const SOURCES = ["params", "query", "body"];

const validate = (schema) => (req, res, next) => {
  const validated = {};
  const errors = [];

  for (const source of SOURCES) {
    if (!schema[source]) continue;

    // req.body is undefined when the client sends nothing
    const result = schema[source].safeParse(req[source] ?? {});

    if (result.success) {
      validated[source] = result.data;
    } else {
      for (const issue of result.error.issues) {
        const field = issue.path.join(".") || source;
        // one message per field is enough for the client
        if (!errors.some((error) => error.field === field)) errors.push({ field, message: issue.message });
      }
    }
  }

  if (errors.length > 0) {
    return next(new AppError(400, "Validation failed", errors));
  }

  req.validated = validated;
  next();
};

export default validate;
