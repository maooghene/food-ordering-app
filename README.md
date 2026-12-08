# Food Ordering App

A food ordering system. Customers browse meals, add them to a cart, place orders
and track order status. Administrators manage meals and move orders through
their processing stages.

This is a capstone project for the TS Academy Backend Development programme.

## Repository layout

| Folder      | What it contains                                              |
| ----------- | ------------------------------------------------------------- |
| `backend/`  | The REST API (Node.js, Express, PostgreSQL, Prisma)           |

The project is a backend MVP. A frontend is out of scope for now, which is why
only `backend/` exists today. Everything you need to run the API is inside it.

## Getting started

```bash
git clone https://github.com/maooghene/food-ordering-app.git
cd food-ordering-app/backend
npm install
cp .env.example .env     # then fill in your real values
npx prisma migrate dev
```

Run all `npm` and `npx prisma` commands from inside `backend/`, because that is
where `package.json` lives.

Full documentation (endpoints, environment variables, testing, deployment) will
live in `backend/README.md` as the build progresses.
