# Gala Plan

Choose an event type, pick the inclusions for each theme and save a clear plan.

## About

Gala Plan is an events planner information system. The plan board opens with the event types (Baptismal, Birthday, Wedding, Debut) as buttons. Choosing one shows its themes as columns, and each column lists the inclusions of that theme, such as the backdrop, the cake, the souvenirs and the catering. Star the inclusions you want and set the quantity (1 pc, 3 heads and so on), then press OK for the summary. The summary groups the picks by theme with a number, shows each line total and the grand total, and Save keeps a copy on your device so you can open it again later.

Admins see a Next button on the board. It opens the input page, where they pick a category and a theme and add a new category, theme or inclusion. Admins can also edit and delete anything from its own page. Users sign up with a name, email and password, can set a profile photo and can browse, pick and save plans. Search covers categories, themes and inclusions. Prices are in Philippine pesos.

The system is local first. All data lives in a SQLite file on your own machine, nothing is loaded from the internet at runtime and the session secret is created on the first run if you do not set one. Picks and saved plans stay in your browser. It works with no internet and on a local network.

The database starts empty. In the backend folder, `npm run seed` creates the admin account (admin@local.com, admin777, John Ruenz by default), `npm run seed:info` loads sample data (4 event types, 14 themes and 98 inclusions, all made up) and `npm run seed:reset` deletes everything. The backend listens on 0.0.0.0:4058 and the frontend on 0.0.0.0:6058.

## Installation

```bash
cd stack/backend
npm install
cp .env.example .env
npm run seed
npm run seed:info
npm run dev
```

In a second terminal:

```bash
cd stack/frontend
npm install
npm run dev
```

## Usage

- Open http://localhost:6058 and press Start.
- On the board, pick an event type, star inclusions, set quantities, then press OK and Save.
- Log in as the admin to see Next, the input page and the edit and delete buttons.
- `SESSION_SECRET` is optional. When it is empty the backend creates one in `backend/data/session_secret`.

## Credits

- Author: ryzkeos
- Published: December 5, 2026
- Built with: React, TypeScript, Vite, Node.js, SQLite

## Version history

### v0.1 (2026-12-05)

- Added the plan board with event types, themes and inclusions, quantities and the numbered summary with saved plans.
- Added the admin input page, admin and user accounts, profile photos and search.
- Made it local first with no external resources.
