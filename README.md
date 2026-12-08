# Food Ordering App

A food ordering system. Customers browse meals, add them to a cart, place orders
and track order status. Administrators manage meals and move orders through
their processing stages.

This is a capstone project for the TS Academy Backend Development programme.

## The problem it solves

Small food businesses and campus canteens often take orders by phone calls and
chat messages. Orders get lost, prices are repeated by hand, and customers keep
asking "is my food ready?". This API gives them one place where meals, carts,
orders and order status live.

**Target users:** customers who order food, administrators who run the menu and
process orders, and developers building a front end on top of the API.

## MVP features

- **Customer:** register and log in, browse and search meals, manage a cart,
  place an order, view order history, track order status
- **Admin:** add, update and delete meals, view all orders, move an order
  through its stages
- **Also:** JWT authentication, role-based authorization, request validation,
  rate limiting, centralised error handling, Swagger docs, automated tests

## Tech stack

Node.js, Express 5, PostgreSQL (Neon), Prisma, JWT, Zod, Jest + Supertest,
Swagger UI. Deployed on Render.

## Repository layout

| Folder      | What it contains                                              |
| ----------- | ------------------------------------------------------------- |
| `backend/`  | The REST API (Node.js, Express, PostgreSQL, Prisma)           |

The project is a backend MVP. A frontend is out of scope for now, which is why
only `backend/` exists today. Everything you need to run the API is inside it.

## Quick start

```bash
git clone https://github.com/maooghene/food-ordering-app.git
cd food-ordering-app/backend
npm install
cp .env.example .env     # then fill in your real values
npx prisma migrate dev
npm run dev
```

Run all `npm` and `npx prisma` commands from inside `backend/`.

**Full documentation** (architecture, environment variables, every endpoint,
testing, deployment): [`backend/README.md`](backend/README.md).
Interactive API docs are served at `/api/docs` when the server is running.
