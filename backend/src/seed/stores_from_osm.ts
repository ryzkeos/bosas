import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/connection.js';
import { empty_hours, normalize_hours, parse_osm_hours, uniform_hours, type Hours } from '../lib/hours.js';
import { mulberry32, pick, shuffle } from '../lib/rng.js';
import { BRANDS, OSM_KIND_TO_TYPE, PRODUCTS, TYPE_CATEGORIES } from './catalog.js';

interface PlaceRow {
  osm_type: string;
  osm_id: number;
  name: string | null;
  kind: string | null;
  brand: string | null;
  street: string | null;
  phone: string | null;
  opening_hours: string | null;
  lat: number;
  lng: number;
}

const FALLBACK_NAMES: Record<string, string[]> = {
  pet_shop: ['Paws and Claws', 'Pet Depot', 'Happy Tails Pet Shop'],
  pet_supply: ['Pet Supply Hub', 'Pet Mart'],
  general: ['Corner Mart', 'Quick Stop'],
  boutique: ['Furry Boutique', 'Pet Style Corner'],
  wholesale: ['Bulk Pet Supply', 'Pet Wholesale Hub'],
  aquarium: ['Aqua World', 'Fish and Tank Corner'],
};

const DESCRIPTIONS: Record<string, string> = {
  pet_shop: 'A pet shop with collars, beds, toys and everyday pet supplies.',
  pet_supply: 'A pet supply store with a wide range of food bowls, toys and grooming tools.',
  general: 'A general store with a small pet corner for quick picks.',
  boutique: 'A local boutique with handmade collars, clothes and beds.',
  wholesale: 'A wholesale seller of pet supplies in bulk for breeders, shelters and pet shops.',
  aquarium: 'An aquarium shop with tanks, filters and fish supplies.',
};

function default_hours(type: string, rng: () => number): Hours {
  if (type === 'general' && rng() < 0.3) return uniform_hours('00:00', '24:00');
  const open = type === 'pet_supply' ? '08:00' : type === 'aquarium' ? '10:00' : type === 'boutique' ? '09:00' : '08:30';
  const close = type === 'pet_supply' ? '21:00' : type === 'aquarium' ? '19:00' : type === 'boutique' ? '18:00' : '20:00';
  const hours = uniform_hours(open, close);
  if (type === 'wholesale' || type === 'boutique') hours.sun = rng() < 0.5 ? null : { open: '07:00', close: '12:00' };
  return hours;
}

export function sync_stores_from_osm(): { created: number; total: number } {
  const places = db.prepare('SELECT osm_type, osm_id, name, kind, brand, street, phone, opening_hours, lat, lng FROM osm_places').all() as PlaceRow[];
  const exists = db.prepare('SELECT 1 FROM stores WHERE osm_ref = ?');
  const categories = db.prepare('SELECT id, slug FROM categories').all() as { id: string; slug: string }[];
  const category_id = new Map(categories.map(row => [row.slug, row.id]));

  const insert_store = db.prepare(`
    INSERT INTO stores (id, name, description, store_type, address_street, address_city, address_state, address_country, lat, lng, phone, hours,
      offers_delivery, offers_pickup, cold_chain, price_level, is_verified, osm_ref)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insert_product = db.prepare('INSERT INTO products (id, store_id, category_id, name, brand, price, size_label, quantity, in_stock, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');

  let created = 0;
  db.transaction(() => {
    for (const place of places) {
      const ref = `${place.osm_type}/${place.osm_id}`;
      if (exists.get(ref)) continue;
      const rng = mulberry32(place.osm_id * 31 + place.osm_type.length);
      const type = OSM_KIND_TO_TYPE[place.kind ?? ''] ?? 'general';
      const name = place.name ?? place.brand ?? `${pick(rng, FALLBACK_NAMES[type])} ${place.osm_id % 1000}`;
      const hours = parse_osm_hours(place.opening_hours) ?? default_hours(type, rng);
      const store_id = uuidv4();
      const delivery = type === 'pet_shop' || type === 'wholesale' ? rng() < 0.75 : rng() < 0.3;
      const price_level = type === 'wholesale' ? 1 : type === 'pet_shop' ? 2 : 1 + Math.floor(rng() * 3);

      insert_store.run(
        store_id, name, DESCRIPTIONS[type], type, place.street, null, null, null, place.lat, place.lng, place.phone,
        JSON.stringify(normalize_hours(hours ?? empty_hours())), delivery ? 1 : 0, 1, type === 'pet_shop' || type === 'wholesale' || rng() < 0.6 ? 1 : 0,
        price_level, rng() < 0.6 ? 1 : 0, ref,
      );

      const plan = TYPE_CATEGORIES[type];
      const slugs = [...plan.core, ...shuffle(rng, plan.extra).slice(0, Math.floor(rng() * (plan.extra.length + 1)))];
      const price_factor = price_level === 1 ? 0.92 : price_level === 3 ? 1.12 : 1;
      for (const slug of slugs) {
        const cat = category_id.get(slug);
        if (!cat) continue;
        const templates = shuffle(rng, PRODUCTS[slug]).slice(0, 2 + Math.floor(rng() * 3));
        for (const template of templates) {
          const quantity = rng() < 0.1 ? 0 : 1 + Math.floor(rng() * 40);
          const price = Math.round((template.min + rng() * (template.max - template.min)) * price_factor);
          insert_product.run(uuidv4(), store_id, cat, template.name, pick(rng, BRANDS), price, template.size, quantity, quantity > 0 ? 1 : 0, JSON.stringify(template.tags));
        }
      }
      created += 1;
    }
  })();
  const total = (db.prepare('SELECT COUNT(*) AS total FROM stores').get() as { total: number }).total;
  return { created, total };
}

export function seed_reviews_and_favorites() {
  const buyer = db.prepare("SELECT id FROM users WHERE role = 'buyer' ORDER BY created_at LIMIT 1").get() as { id: string } | undefined;
  if (!buyer) return 0;
  const reviewed = (db.prepare('SELECT COUNT(*) AS total FROM reviews').get() as { total: number }).total;
  if (reviewed > 0) return 0;

  const stores = db.prepare('SELECT id FROM stores ORDER BY id LIMIT 60').all() as { id: string }[];
  const comments = [
    'Good quality products and friendly staff.',
    'Good prices on toys and leashes. Staff were helpful.',
    'Clean store and the shelves were well kept.',
    'Limited choice but the quality was fine.',
    'Easy to find from the main road and quick to shop.',
    'Great selection of beds and toys.',
  ];
  const insert_review = db.prepare('INSERT OR IGNORE INTO reviews (id, store_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)');
  const insert_favorite = db.prepare('INSERT OR IGNORE INTO favorites (user_id, store_id) VALUES (?, ?)');
  const rng = mulberry32(20251);
  let count = 0;
  db.transaction(() => {
    stores.forEach((store, index) => {
      if (rng() < 0.55) {
        insert_review.run(uuidv4(), store.id, buyer.id, 3 + Math.floor(rng() * 3), pick(rng, comments));
        count += 1;
      }
      if (index < 5) insert_favorite.run(buyer.id, store.id);
    });
  })();
  refresh_all_ratings();
  return count;
}

export function refresh_all_ratings() {
  db.exec(`
    UPDATE stores SET
      review_count = (SELECT COUNT(*) FROM reviews WHERE reviews.store_id = stores.id),
      average_rating = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews WHERE reviews.store_id = stores.id), 0)
  `);
}
