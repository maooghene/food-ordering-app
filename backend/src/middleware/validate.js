// Route middleware: validate req.body against a Zod schema before the
// controller runs. On failure Zod throws, and errorHandler turns it into a 400
// that lists each invalid field. On success req.body is replaced with the
// cleaned data (trimmed, lowercased, unknown fields removed).
//
// Usage: router.post('/register', validate(registerSchema), register);
const validate = (schema) => (req, res, next) => {
  // Express 5 leaves req.body undefined when no body was sent.
  req.body = schema.parse(req.body ?? {});
  next();
};

export default validate;
