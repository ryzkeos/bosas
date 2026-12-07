# Animal Classification

Animal classification tree system.

## About

Follow the animal kingdom from the root down to a single species. Every level on the path has its own description, so you can see why an animal belongs where it does.

The tree runs 7 levels deep: Kingdom, Group, Class, Order, Family, Genus, Species. The sample data covers Dog, Whale, Cat, Eagle, Snake, Frog, Tuna, Butterfly, Spider and Octopus.

| Role | Can do |
| --- | --- |
| Guest | Browse the tree, read every level, build and read a summary |
| User | Everything a guest can do, plus save and reopen summaries and manage a profile |
| Admin | Everything a user can do, plus add, edit and delete tree items, manage users and read the activity log |

## Installation

Requirements: Node.js 22 or newer.

```bash
cd tree
npm run install_all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
npm run seed
npm run seed:info
npm run dev
```

- Frontend: http://localhost:6065
- Backend API: http://localhost:4065/api
- Other devices on the same network open http://YOUR_LAN_IP:6065. Both servers listen on all interfaces and CORS allows every origin.

## Usage

| Command | What it does |
| --- | --- |
| `npm run seed` | Wipes the database and creates only the admin and the root, Animals |
| `npm run seed:info` | Adds the animal tree, a demo user and 2 saved summaries |
| `npm run seed:reset` | Wipes the whole database |

Admin: John Ruenz, `admin@local.com`, password `admin777` (change it with `ADMIN_*` in `backend/.env`). Demo user after `seed:info`: `user@local.com`, password `Password123`.

Upgrading from an older version: if `backend/.env` sets `DB_PATH`, change it to `data/animal_tree.sqlite`, then run `npm run seed` and `npm run seed:info`.

Tap a node to select it. The classification panel describes each level from the root to that node. Add a species to the summary, then save it.

## Credits

- Author: ryzkeos
- Published: 2026-11-30
- Stack: Next, React, TypeScript, Express, SQLite

## Version History

### v0.6 (2026-12-07)

- Changed the system to animal classification with 7 ranks, a description for every level, and species details.

### v0.5 (2026-12-07)

- Tree view upgrade: zoom controls, legend, framed canvas, grouped toolbar and a clearer operation log.

### v0.4 (2026-12-07)

- Redesigned tree: compact toolbar, centered node boxes, highlighted path with a bold selected node, and a simpler operation log.

### v0.3 (2026-12-07)

- Summaries list every path node by node, from the root to the pack, on screen and in copied text.

### v0.2 (2026-12-02)

- Full tree diagram, tree tools with an operation log, path lines in the summary, and fixes for truncated labels.

### v0.1 (2026-11-30)

- First release with the 7 level frozen food tree, category cards, pathway diagram, product information, generated and saved summaries, guest, user and admin roles, tree and user management, profile photos, and the seed commands.
