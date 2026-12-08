// An error we throw on purpose, for problems the client caused (bad input,
// missing record, no permission...). The error handler turns it into a clean
// JSON response. Anything that is NOT an AppError is treated as a server bug.
//
//   throw new AppError(404, "Meal not found");
export default class AppError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors; // optional: [{ field, message }] for validation failures
  }
}
