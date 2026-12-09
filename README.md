# Food Ordering App

REST API for a food ordering system. Customers browse meals, add them to a cart,
place orders and track the status. Admins manage meals and move orders through
their stages.

Capstone project for the TS Academy Backend Development programme.

- **Live API:** https://food-ordering-api-61yg.onrender.com  ·  health check: https://food-ordering-api-61yg.onrender.com/api/health
- **API docs (Swagger):** https://food-ordering-api-61yg.onrender.com/api/docs  ·  OpenAPI JSON: https://food-ordering-api-61yg.onrender.com/api/docs/json
- **Repository:** https://github.com/maooghene/food-ordering-app

This is a backend MVP, so there is no front end. All the code lives in the
`backend/` folder, and every path below that starts with `src/`, `prisma/`,
`scripts/` or `tests/` is inside it.

## About the project

### The problem

Small food businesses and campus canteens often take orders by phone calls and
chat messages. Orders get lost, prices are repeated by hand, and customers
keep asking "is my food ready?". This API gives them one place where meals,
carts, orders and order status live.

### Who it is for

- **Customers** who want to see what is available, order, and follow their order.
- **Administrators** (the vendor's staff) who keep the menu up to date and move
  each order through preparation.
- **Developers** building a web or mobile front end on top of this API.

### MVP features

**Customer**

1. Register and log in
2. Browse available meals, with search, price filter and pagination
3. View one meal
4. Add meals to a cart, change quantities, remove meals
5. Place an order from the cart
6. View order history and track the status of an order

**Administrator**

1. Log in
2. Add, update and delete meals (including marking a meal unavailable)
3. View all orders, filtered by status
4. Move an order through its stages (`PENDING → CONFIRMED → PREPARING → READY → COMPLETED`, or `CANCELLED` before it is ready)

**Business rules the API enforces:** one cart per user; at most 20 of one meal in
a cart; sold-out meals cannot be added or ordered; the order total is always
calculated on the server from database prices; an order keeps a copy of each
meal's name and price; orders can only follow the allowed status moves; users
can only see their own carts and orders.

## Tech stack

Node.js 20+ (ES modules) · Express 5 · PostgreSQL (Neon) · Prisma 6 · JWT ·
bcryptjs · Zod (validation) · helmet · CORS · express-rate-limit ·
Swagger UI · Jest + Supertest

## Architecture

Each request passes through clear layers, and each layer has one job:

```
route → [rate limit] → userAuth/adminAuth → validate(schema) → controller → service → Prisma → response
                                                                                  ↓ (on any error)
                                                                             errorHandler
```

| Folder                     | Job                                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------- |
| `backend/prisma/`          | Database models and migrations                                                         |
| `backend/src/routes/`      | Which URL goes to which controller, and which middleware guards it                     |
| `backend/src/middleware/`  | `userAuth`, `adminAuth`, `validate`, `rateLimiter`, `notFound`, `errorHandler`         |
| `backend/src/validations/` | Zod schemas that check and clean `body`, `params` and `query` before the controller    |
| `backend/src/controllers/` | Thin: read the checked input, call a service, send the response                        |
| `backend/src/services/`    | Business logic and database access. They know nothing about `req` or `res`             |
| `backend/src/utils/`       | `AppError`, response helpers, pagination, money (kobo) maths, token helpers, constants |
| `backend/src/docs/`        | The OpenAPI spec behind `/api/docs`                                                    |
| `backend/scripts/`         | `createAdmin.js`, to create the first admin                                            |
| `backend/tests/`           | Unit tests (utils, validations, middleware) and integration tests (every endpoint)     |

**Errors.** Services throw `AppError(status, message)` for problems the client
caused. The `errorHandler` turns it into JSON. Unknown errors become a generic
500, and their details stay in the server log.

**Validation.** `validate(schema)` runs before the controller and puts the
cleaned values in `req.validated`. Unknown fields are dropped, so a client can
never sneak in something like `role: "ADMIN"`.

## Database

PostgreSQL (hosted on Neon), accessed through Prisma. The schema is in
`backend/prisma/schema.prisma`, and the migrations are in
`backend/prisma/migrations/`. Prisma's
schema file plays the part of a `models/` folder.

| Table       | Purpose                                                       | Key fields                                                    |
| ----------- | ------------------------------------------------------------- | ------------------------------------------------------------- |
| `User`      | Accounts for customers and admins                             | `email` (unique), `password` (bcrypt hash), `role`, `tokenVersion` |
| `Food`      | Meals on the menu                                             | `name`, `price` (Decimal 10,2), `isAvailable`, `imageUrl`     |
| `Cart`      | One cart per user                                             | `userId` (unique)                                             |
| `CartItem`  | A meal in a cart                                              | `cartId`, `foodId`, `quantity`; unique on (`cartId`, `foodId`) |
| `Order`     | A placed order                                                | `userId`, `totalAmount`, `status`                             |
| `OrderItem` | A snapshot of what was bought                                 | `foodName`, `unitPrice`, `quantity` copied at order time      |

Enums: `Role` (`CUSTOMER`, `ADMIN`) and `OrderStatus` (`PENDING`, `CONFIRMED`,
`PREPARING`, `READY`, `COMPLETED`, `CANCELLED`).

**Relationships**

```
User 1 ── 1 Cart 1 ── n CartItem n ── 1 Food
User 1 ── n Order 1 ── n OrderItem n ── 0..1 Food
```

**Design decisions**

- Prices use `Decimal(10,2)`, and totals are added up in kobo on the server to avoid rounding errors.
- `OrderItem` copies the meal name and price, and its `foodId` is set to null if the meal is deleted, so old orders never change.
- Deleting a user's cart cascades to its items, and deleting a meal removes it from carts.
- Indexes: `Food(isAvailable)`, `Order(userId, createdAt)` and `Order(status)`, which match the list queries.
- Every table has `createdAt`, and the mutable ones have `updatedAt`.

### Sample data

```bash
npm run seed:meals     # adds 8 sample meals, and skips any that already exist
```

## Getting started

```bash
git clone https://github.com/maooghene/food-ordering-app.git
cd food-ordering-app/backend
npm install
cp .env.example .env        # then fill in your real values
npx prisma migrate dev      # creates the tables
npm run dev                 # http://localhost:5000
```

Run every `npm` and `npx prisma` command from inside `backend/`.

### Environment variables

| Variable         | Required | Meaning                                                        |
| ---------------- | -------- | -------------------------------------------------------------- |
| `DATABASE_URL`   | yes      | PostgreSQL connection string (Neon)                            |
| `JWT_SECRET`     | yes      | Secret used to sign tokens, at least 16 characters             |
| `JWT_EXPIRES_IN` | no       | Token lifetime, default `1d` (`.env.example` sets `7d`)        |
| `PORT`           | no       | Default `5000`                                                 |
| `NODE_ENV`       | no       | `development`, `production` or `test`                          |

The server refuses to start if `DATABASE_URL` or `JWT_SECRET` is missing or weak.

### Creating the first admin

Registration always creates a `CUSTOMER`. To get an admin:

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='Str0ngPassw0rd' ADMIN_NAME='Mao' npm run seed:admin
```

## Scripts

| Command                 | What it does                                          |
| ----------------------- | ----------------------------------------------------- |
| `npm run dev`           | Start with auto-restart (nodemon)                     |
| `npm start`             | Start normally (production)                           |
| `npm test`              | Run all tests                                         |
| `npm run test:coverage` | Run tests and print coverage                          |
| `npm run build`         | `prisma generate` + `prisma migrate deploy` (Render)  |
| `npm run prisma:studio` | Browse the database in the browser                    |
| `npm run seed:admin`    | Create or promote an admin                            |
| `npm run seed:meals`    | Add 8 sample meals (skips ones that exist)            |

## Testing

```bash
npm test
```

Tests never touch a real database: `backend/tests/helpers/fakePrisma.js` is an
in-memory stand-in, and `backend/tests/setup.js` forces safe fake settings. They cover
every endpoint (success and failure cases), plus the validation schemas, utils
and middleware.

## Response format

```json
{ "success": true,  "message": "Meals retrieved", "data": { }, "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 } }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "price", "message": "..." }] }
```

`meta` appears on paginated lists only. `errors` appears on validation failures only.

| Status | Meaning                                                   |
| ------ | --------------------------------------------------------- |
| 400    | Validation failed or bad input                            |
| 401    | Missing, invalid or expired token, or logged out          |
| 403    | Logged in, but not an admin                               |
| 404    | Meal, order or route not found                            |
| 409    | Conflict (email taken, meal sold out, illegal status move)|
| 413    | Request body over 10 KB                                   |
| 429    | Rate limit reached                                        |
| 500    | Server error                                              |

## Endpoints

Protected routes need the header `Authorization: Bearer <token>`.

### Auth

| Method | URL                  | Access | Body                    |
| ------ | -------------------- | ------ | ----------------------- |
| POST   | `/api/auth/register` | public | `name`, `email`, `password` |
| POST   | `/api/auth/login`    | public | `email`, `password`     |
| GET    | `/api/auth/me`       | user   |                         |
| POST   | `/api/auth/logout`   | user   |                         |

Passwords are 8 to 72 characters with a letter and a number. Logout raises the
user's `tokenVersion`, which cancels their tokens on every device.

### Meals

| Method | URL                    | Access | Notes                                                      |
| ------ | ---------------------- | ------ | ---------------------------------------------------------- |
| GET    | `/api/foods`           | public | Query: `search`, `minPrice`, `maxPrice`, `page`, `limit`   |
| GET    | `/api/foods/:id`       | public |                                                            |
| POST   | `/api/admin/foods`     | admin  | `name`, `price`; optional `description`, `imageUrl`, `isAvailable` |
| PUT    | `/api/admin/foods/:id` | admin  | Send only the fields to change                             |
| DELETE | `/api/admin/foods/:id` | admin  | Past orders keep their own copy of name and price          |

### Cart

| Method | URL                 | Access | Body                              |
| ------ | ------------------- | ------ | --------------------------------- |
| GET    | `/api/cart`         | user   |                                   |
| POST   | `/api/cart`         | user   | `foodId`, `quantity` (default 1)  |
| PUT    | `/api/cart/:foodId` | user   | `quantity` (replaces the old one) |
| DELETE | `/api/cart/:foodId` | user   |                                   |

Quantity is a whole number from 1 to 20.

### Orders

| Method | URL                              | Access | Notes                                  |
| ------ | -------------------------------- | ------ | -------------------------------------- |
| POST   | `/api/orders`                    | user   | Turns the cart into an order           |
| GET    | `/api/orders`                    | user   | Your orders. Query: `status`, `page`, `limit` |
| GET    | `/api/orders/:id`                | user   | Track one order                        |
| GET    | `/api/admin/orders`              | admin  | Everyone's orders. Same query options  |
| PATCH  | `/api/admin/orders/:id/status`   | admin  | Body: `status`                         |

Order status moves `PENDING → CONFIRMED → PREPARING → READY → COMPLETED`. An
order can be `CANCELLED` any time before it is `READY`. Any other move returns 409.

## Security

- Passwords hashed with bcrypt; the hash is never returned
- Login takes the same time for unknown emails, so registered emails can't be guessed
- JWT with a fixed algorithm (HS256), plus `tokenVersion` so logout really works
- Role is read from the database on every request, and registration cannot set it
- Every input validated and cleaned with Zod; unknown fields dropped
- Rate limiting: 300 requests / 15 min per IP overall, 20 / 15 min on login and register
- `helmet` security headers, 10 KB body limit, CORS enabled
- Orders are created in a database transaction, so a double click cannot make two orders
- Prices are calculated on the server from the database, never taken from the client

## Deploying (Render + Neon)

1. Create a PostgreSQL database on [Neon](https://neon.tech) and copy its connection string.
2. Push this repository to GitHub.
3. On [Render](https://render.com): **New → Blueprint**, pick the repository. It reads `render.yaml` at the repository root.
   (Or create a Web Service by hand: root directory `backend`, build command `npm install && npm run build`, start command `npm start`.)
4. In the service's **Environment** tab, set `DATABASE_URL` and `JWT_SECRET`.
5. Deploy. `npm run build` generates the Prisma client and applies the migrations.
6. Open `/api/health`, then `/api/docs`.
7. Create the first admin by running `npm run seed:admin` locally with `DATABASE_URL` pointing at the Neon database.

On Render's free plan the service sleeps when idle, so the first request after a
pause can take about 30 seconds.
