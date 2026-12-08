// Starts the server. All the Express setup is in app.js.
import "dotenv/config";
import app from "./app.js";

// Stop immediately, with a clear message, if the .env file is incomplete.
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing from .env");
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  throw new Error("JWT_SECRET in .env must be at least 16 characters");
}

const port = process.env.PORT || 5000;

app.listen(port, () => console.log(`Server started on PORT:${port}`));
