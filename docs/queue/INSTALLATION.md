# Next Patient installation

Needs Node.js 22 or newer.

## Backend

```bash
cd queue/backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

The backend runs on port 4059.

## Frontend

```bash
cd queue/frontend
cp .env.example .env
npm install
npm run dev
```

The frontend runs on port 6059 and sends `/api` to the backend. Open `http://localhost:6059`, or use your computer address from another device on the same network. The waiting board is at `http://localhost:6059/board`.

## Seed commands

Run these in `queue/backend`. Stop the backend before `seed:reset`.

| Command | What it does |
| --- | --- |
| `npm run seed` | Creates the admin John Ruenz with `admin@local.com` and `admin777`. |
| `npm run seed:info` | Adds six doctors, desk and cashier accounts, twelve patients, payments and queue lines for the presentation. |
| `npm run seed:reset` | Wipes the whole database. Run `npm run seed` again after it. |

## Logins from the sample information

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@local.com` | `admin777` |
| Information desk | `desk@local.com` | `desk7777` |
| Cashier | `cashier@local.com` | `cashier777` |
| Doctors DR1 to DR6 | `dr1@local.com` to `dr6@local.com` | `doctor777` |

## Production

```bash
cd queue/backend && npm run build && npm start
cd queue/frontend && npm run build && npm run preview
```

The session cookie is `bosas_queue_session`, so it does not clash with the other systems in this repository.
