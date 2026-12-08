// Safety net for errors that never reach a controller (such as broken JSON) or
// that a controller did not catch. Express knows it is an error handler because
// it has four arguments.
const errorHandler = (err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON in request body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large" });
  }

  console.error(err); // details stay on the server
  return res.status(500).json({ success: false, message: "Internal server error" });
};

export default errorHandler;
