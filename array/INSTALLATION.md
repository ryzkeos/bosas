# Installation

## Prerequisites

- Node.js 22.13 or newer and npm.
- No database server is needed. A local SQLite file is created on the first start.

## Backend

```bash
cd array/backend
npm install
cp .env.example .env
```

Set `JWT_SECRET` to a random string of at least 32 characters, then:

```bash
npm run seed
npm run seed:info
npm run dev
```

- Runs on http://localhost:4066 by default.
- `npm run seed` creates the admin: John Ruenz, admin@local.com, admin777.
- `npm run seed:info` loads the mock hotel, the room types, twelve rooms and sample bookings. It also creates guest@local.com with password customer777.
- `npm run seed:reset` wipes the database. Run `npm run seed` after it.

## Frontend

```bash
cd array/frontend
npm install
cp .env.example .env
npm run dev
```

- Runs on http://localhost:6066 by default. `API_TARGET` in `.env` must point to the backend port.
