import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { db } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { authMiddleware, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { normalize_hours, uniform_hours } from '../lib/hours.js';
import { map_store, type StoreRow } from '../lib/stores.js';
import { find_user, map_user } from '../lib/users.js';
import { generateToken } from '../utils/jwt.js';
import { hashPassword, validatePassword } from '../utils/password.js';
import listing_router from './listing.js';

export const register_router = Router();
export const manage_router = Router();

const item_schema = z.object({
  categoryId: z.string().min(1, 'Choose a category'),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  brand: z.string().trim().max(80).nullable().optional(),
  price: z.number().min(0, 'Price cannot be negative').max(1000000),
  sizeLabel: z.string().trim().max(60).nullable().optional(),
  quantity: z.number().int().min(0, 'Quantity cannot be negative').max(100000),
});

const register_schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
  password: z.string().max(100),
  phone: z.string().trim().min(7, 'Enter a valid contact number').max(30),
  address: z.string().trim().min(3, 'Enter your address').max(160),
  businessName: z.string().trim().min(2, 'Business name must be at least 2 characters').max(120),
  coordinates: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  items: z.array(item_schema).max(60).default([]),
});

register_router.post('/register-seller', validateBody(register_schema), async (req, res: Response) => {
  const body = req.body as z.infer<typeof register_schema>;
  const check = validatePassword(body.password);
  if (!check.valid) throw new AppError('WEAK_PASSWORD', check.errors[0], 400, { password: check.errors[0] });
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(body.email)) {
    throw new AppError('EMAIL_TAKEN', 'An account with this email already exists', 409, { email: 'This email is already registered' });
  }
  const categories = new Set((db.prepare('SELECT id FROM categories').all() as { id: string }[]).map(row => row.id));
  body.items.forEach((item, index) => {
    if (!categories.has(item.categoryId)) throw new AppError('CATEGORY_NOT_FOUND', 'Category not found', 404, { [`items.${index}.categoryId`]: 'Choose a category' });
  });
  const hash = await hashPassword(body.password);
  const user_id = uuidv4();
  const store_id = uuidv4();
  db.transaction(() => {
    db.prepare('INSERT INTO users (id, email, password_hash, name, phone, address, lat, lng, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      user_id, body.email, hash, body.name, body.phone, body.address, body.coordinates.lat, body.coordinates.lng, 'seller',
    );
    db.prepare(`
      INSERT INTO stores (id, name, store_type, address_street, lat, lng, phone, hours, offers_delivery, offers_pickup, price_level, owner_id)
      VALUES (?, ?, 'pet_shop', ?, ?, ?, ?, ?, 0, 1, 2, ?)
    `).run(store_id, body.businessName, body.address, body.coordinates.lat, body.coordinates.lng, body.phone, JSON.stringify(normalize_hours(uniform_hours('08:00', '20:00'))), user_id);
    const insert = db.prepare('INSERT INTO products (id, store_id, category_id, name, brand, price, size_label, quantity, in_stock, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    for (const item of body.items) {
      insert.run(uuidv4(), store_id, item.categoryId, item.name, item.brand || null, item.price, item.sizeLabel || null, item.quantity, item.quantity > 0 ? 1 : 0, '[]');
    }
  })();
  const user = find_user(user_id)!;
  res.cookie('bosas_graph_token', generateToken({ id: user.id, email: user.email, name: user.name, role: user.role }), {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  res.status(201).json({ user: map_user(user), storeId: store_id });
});

manage_router.use(authMiddleware, requireRole('seller'));

function owns_store(store_id: string, user_id: string) {
  const row = db.prepare('SELECT owner_id FROM stores WHERE id = ?').get(store_id) as { owner_id: string | null } | undefined;
  if (!row) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  if (row.owner_id !== user_id) throw new AppError('FORBIDDEN', 'This store belongs to another seller', 403);
}

manage_router.get('/store', (req: AuthenticatedRequest, res) => {
  const row = db.prepare('SELECT * FROM stores WHERE owner_id = ?').get(req.user!.id) as StoreRow | undefined;
  if (!row) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  res.json({ data: map_store(row) });
});

manage_router.use((req: AuthenticatedRequest, _res, next: NextFunction) => {
  const user_id = req.user!.id;
  const store_match = req.path.match(/^\/stores\/([^/]+)(\/image)?$/);
  const product_match = req.path.match(/^\/products\/([^/]+)$/);
  if (store_match) {
    owns_store(store_match[1], user_id);
  } else if (product_match) {
    const row = db.prepare('SELECT store_id FROM products WHERE id = ?').get(product_match[1]) as { store_id: string } | undefined;
    if (!row) throw new AppError('PRODUCT_NOT_FOUND', 'Product not found', 404);
    owns_store(row.store_id, user_id);
  } else if (req.path === '/products' && req.method === 'POST') {
    owns_store(String(req.body?.storeId ?? ''), user_id);
  } else {
    throw new AppError('NOT_FOUND', 'Route not found', 404);
  }
  if (req.body && typeof req.body === 'object') delete req.body.isVerified;
  next();
});

manage_router.use(listing_router);
