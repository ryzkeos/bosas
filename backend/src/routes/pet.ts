import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/connection.js';
import { config } from '../config.js';
import { validateBody } from '../middleware/validation.js';
import { open_state } from '../lib/hours.js';
import { store_snap } from '../lib/search.js';
import { parse_hours } from '../lib/stores.js';
import { haversineM } from '../osm/geo.js';
import { getRoadGraph, reachTargets, snapToRoad, WALK_SPEED_MS } from '../osm/roadGraph.js';

const router = Router();
const MAX_SNAP_M = 1000;
const MAX_MATCHES = 12;

const search_schema = z.object({
  items: z.array(z.object({
    name: z.string().trim().min(1, 'Enter an item').max(80),
    quantity: z.number().int().min(1, 'Quantity must be at least 1').max(1000).default(1),
  })).min(1, 'Add at least one item').max(10),
  coordinates: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
  mode: z.enum(['walk', 'drive']).default('drive'),
  optimize: z.enum(['distance', 'time']).default('distance'),
});

interface MatchRow {
  product_id: string;
  product_name: string;
  brand: string | null;
  price: number;
  size_label: string | null;
  quantity: number;
  category_name: string;
  store_id: string;
  store_name: string;
  street: string | null;
  phone: string | null;
  lat: number;
  lng: number;
  hours: string;
  image_url: string | null;
  average_rating: number;
  review_count: number;
}

const like = (value: string) => `%${value.replace(/[%_\\]/g, match => `\\${match}`)}%`;

router.post('/search', validateBody(search_schema), (req, res) => {
  const body = req.body as z.infer<typeof search_schema>;
  const origin = body.coordinates;
  const graph = origin ? getRoadGraph() : null;
  const origin_snap = origin && graph ? snapToRoad(graph, body.mode, origin.lat, origin.lng, MAX_SNAP_M) : null;
  const status = !origin ? 'none' : !graph ? 'no_map_data' : !origin_snap ? 'out_of_coverage' : 'routed';

  const per_item = body.items.map(item => {
    const tokens = item.name.split(/\s+/).filter(Boolean).slice(0, 5);
    const token_sql = "(p.name LIKE ? ESCAPE '\\' OR p.brand LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')";
    const rows = db.prepare(`
      SELECT p.id AS product_id, p.name AS product_name, p.brand, p.price, p.size_label, p.quantity, c.name AS category_name,
        s.id AS store_id, s.name AS store_name, s.address_street AS street, s.phone, s.lat, s.lng, s.hours, s.image_url, s.average_rating, s.review_count
      FROM products p JOIN categories c ON c.id = p.category_id JOIN stores s ON s.id = p.store_id
      WHERE s.is_active = 1 AND p.quantity > 0 AND ${tokens.map(() => token_sql).join(' AND ')}
    `).all(...tokens.flatMap(token => [like(token), like(token), like(token)])) as MatchRow[];
    return { item, rows };
  });

  const reached = new Map<number, { distanceM: number; durationS: number }>();
  const snaps = new Map<string, { node: number; distanceM: number } | null>();
  if (status === 'routed' && graph && origin_snap) {
    const targets = new Set<number>();
    const seen = new Set<string>();
    for (const { rows } of per_item) {
      for (const row of rows) {
        if (seen.has(row.store_id)) continue;
        seen.add(row.store_id);
        const snap = store_snap(graph, body.mode, { id: row.store_id, lat: row.lat, lng: row.lng } as Parameters<typeof store_snap>[2]);
        snaps.set(row.store_id, snap);
        if (snap) targets.add(snap.node);
      }
    }
    for (const [node, hit] of reachTargets(graph, body.mode, body.optimize, origin_snap.node, targets, Infinity)) reached.set(node, hit);
  }

  const speed = body.mode === 'walk' ? WALK_SPEED_MS : 6;
  const results = per_item.map(({ item, rows }) => {
    const matches = rows.map(row => {
      let distance_m: number | null = null;
      let duration_s: number | null = null;
      let routed = false;
      if (origin) {
        const snap = snaps.get(row.store_id);
        const hit = snap ? reached.get(snap.node) : undefined;
        if (origin_snap && snap && hit) {
          const offset = origin_snap.distanceM + snap.distanceM;
          distance_m = Math.round(hit.distanceM + offset);
          duration_s = Math.round(hit.durationS + offset / WALK_SPEED_MS);
          routed = true;
        } else {
          distance_m = Math.round(haversineM(origin.lat, origin.lng, row.lat, row.lng) * 1.3);
          duration_s = Math.round(distance_m / speed);
        }
      }
      const state = open_state(parse_hours(row.hours), config.timezone);
      return {
        productId: row.product_id,
        productName: row.product_name,
        brand: row.brand,
        categoryName: row.category_name,
        price: row.price,
        total: Math.round(row.price * item.quantity * 100) / 100,
        sizeLabel: row.size_label,
        available: row.quantity,
        enough: row.quantity >= item.quantity,
        store: {
          id: row.store_id,
          name: row.store_name,
          street: row.street,
          phone: row.phone,
          imageUrl: row.image_url,
          averageRating: row.average_rating,
          reviewCount: row.review_count,
          isOpen: state.open,
          openLabel: state.label,
          coordinates: { lat: row.lat, lng: row.lng },
        },
        distanceM: distance_m,
        durationS: duration_s,
        routed,
      };
    });
    const null_last = (a: number | null, b: number | null) => (a === null ? 1 : b === null ? -1 : a - b);
    matches.sort((a, b) => Number(b.enough) - Number(a.enough) || Number(b.routed) - Number(a.routed) || (body.optimize === 'time' ? null_last(a.durationS, b.durationS) : null_last(a.distanceM, b.distanceM)) || (a.price - b.price) || a.store.name.localeCompare(b.store.name));
    const taken = new Set<string>();
    const best = matches.filter(match => {
      if (taken.has(match.store.id)) return false;
      taken.add(match.store.id);
      return true;
    });
    return { name: item.name, quantity: item.quantity, total: best.length, matches: best.slice(0, MAX_MATCHES) };
  });

  res.json({ origin: { status }, mode: body.mode, optimize: body.optimize, items: results });
});

export default router;
