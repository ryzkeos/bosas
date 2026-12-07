# Installation

Requires Node.js 22.13 or newer.

```
cd linked-list/backend && npm install && cp .env.example .env && npm run seed && npm run dev
cd linked-list/frontend && npm install && npm run dev
```

The api listens on port 4057 and the app on port 6057. The database is created at `linked-list/backend/data/mic_queue.sqlite`.

## Production

```
cd linked-list/frontend && npm run build && cd ../backend && npm run build && npm start
```

The backend serves `linked-list/frontend/dist` on port 4057.

## Seed Scripts

- `npm run seed`: creates the admin account only
- `npm run seed:info`: adds a sample queue with four songs
- `npm run seed:reset`: wipes all data

Default admin: admin@local.com / admin777 (John Ruenz). Change it in `.env` for real use.

Accounts have a role, admin or user. Only admins can change the queue or open the Admin tab. Existing accounts become admins when the database upgrades. More accounts are created from the Admin tab. Admins can edit, disable or reset any account. Disabled accounts cannot log in, and existing accounts stay active after the database upgrades.

## Tests

```
cd linked-list/backend && npm test && npm run typecheck
```
