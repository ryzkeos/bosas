# Paw Trail

Find pet accessory sellers by the road you will actually take.

## About

Paw Trail is a pet product finder. A buyer lists the pet accessory items they need with quantities, pins their location, and sees which sellers have each item in stock. Sellers are ranked by real road distance and travel time, calculated on a road graph built from OpenStreetMap, instead of the straight line.

Buyers can:

- Enter their name, contact number and address, then save the details.
- Pin a location with their device or a map click and choose drive or walk.
- Build a shopping list with a quantity per item and press Find on one item or Find All Items.
- Read a summary with total cost, sellers and trip distance, and a ranked seller list per item with price, stock, distance, travel time, opening state and a call link.
- See a numbered map with a colored road route from their pin to the chosen seller of each item.
- Browse every seller with filters, open store pages, save stores and write reviews.

Sellers can register themselves with their name, contact number, address, business name, a pinned location and their items. They then manage their business details, hours, cover image, items, prices and stock quantities.

Admins manage all stores, products, categories, users, reviews and map data.

## Installation

See [INSTALLATION.md](../docs/graph/INSTALLATION.md).

## Usage

1. Run `npm run seed:info` in `graph/backend/`. It imports roads and shops from `graph/backend/osm/`, creates the accounts and pet accessory categories, and lists a seller with pet accessory items for every shop found. Only pet stores (`shop=pet`, `pet_grooming`, `aquarium`) are imported.
2. Start the backend and frontend, then open http://localhost:6056.

Demo logins after seeding:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@local.com | admin777 |
| Buyer | buyer@pawtrail.com | Password123 |
| Seller | seller@pawtrail.com | Password123 |

Items, prices, stock and reviews created by the seed are sample data.

## Structure

```
graph/
  backend/   express, sqlite, road graph (a star routing)
  frontend/  react, typescript, vite, leaflet
```

## Credits

Author: ryzkeos
Published: December 2026
Map data: OpenStreetMap contributors

## Version history

- v0.1: first release with the shopping list finder, per item road ranking and routes, seller registration and self service, reviews, saved stores and the admin area.
- v0.2: redesigned find pet gear page with a three step trail, route map header, top match tag, seller list retry and sentence case labels. The whole app now uses the linked list theme (pink accent, dark by default, Segoe UI).
