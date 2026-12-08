# Food Ordering API (backend)

## Folder structure

    prisma/schema.prisma    the models (what mern-auth had in models/)
    src/server.js           starts the server
    src/app.js              Express setup and routes
    src/config/prisma.js    database connection
    src/routes/             which URL goes to which function
    src/middleware/         checks that run before a controller
    src/controllers/        the logic: input checks, database, response
    tests/                  automated tests (npm test)

## How a request flows

route -> middleware (if protected) -> controller -> database -> response

## Why there is no services folder

The capstone allows a different structure if it can be justified. This API is
small, so each controller holds its own input checks and business rules. One
function can be read from top to bottom to see what an endpoint requires.

## Endpoints

| Method | URL                | Needs                 | Success |
| ------ | ------------------ | --------------------- | ------- |
| GET    | /api/health        | nothing               | 200     |
| POST   | /api/auth/register | name, email, password | 201     |
| POST   | /api/auth/login    | email, password       | 200     |
| GET    | /api/auth/me       | Bearer token          | 200     |
| POST   | /api/auth/logout   | Bearer token          | 200     |
| GET    | /api/foods         | nothing               | 200     |
| GET    | /api/foods/:id     | meal id               | 200     |
| POST   | /api/admin/foods   | admin token, name, price | 201  |
| PUT    | /api/admin/foods/:id | admin token, fields to change | 200 |
| DELETE | /api/admin/foods/:id | admin token         | 200     |

| Method | URL               | Needs                      |
| ------ | ----------------- | -------------------------- |
| GET    | /api/cart         | token                      |
| POST   | /api/cart         | token, foodId, quantity (optional) |
| PUT    | /api/cart/:foodId | token, quantity            |
| DELETE | /api/cart/:foodId | token                      |

| Method | URL                          | Needs               |
| ------ | ---------------------------- | ------------------- |
| POST   | /api/orders                  | token, filled cart  |
| GET    | /api/orders                  | token               |
| GET    | /api/orders/:id              | token               |
| GET    | /api/admin/orders            | admin token         |
| PATCH  | /api/admin/orders/:id/status | admin token, status |

Order status moves PENDING, CONFIRMED, PREPARING, READY, COMPLETED. An order
can be CANCELLED any time before it is READY. Both order lists accept
`status`, `page` and `limit`.

`GET /api/foods` lists available meals only, and accepts `search`, `minPrice`,
`maxPrice`, `page` and `limit`. Optional meal fields: `description`,
`imageUrl`, `isAvailable`.

Logout raises the user's `tokenVersion`, which cancels their tokens on every
device. The client should also delete its copy of the token.
