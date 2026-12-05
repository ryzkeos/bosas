import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { remove_upload, store_image_upload } from '../middleware/upload.js';
import { validateBody } from '../middleware/validation.js';
import { normalize_hours } from '../lib/hours.js';
import { map_product, map_store, type ProductRow, type StoreRow } from '../lib/stores.js';
import { PET_TAGS, STORE_TYPES } from '../seed/catalog.js';

const router = Router();

export const store_schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  storeType: z.enum(STORE_TYPES),
  address: z
    .object({
      street: z.string().trim().max(160).nullable().optional(),
      city: z.string().trim().max(80).nullable().optional(),
      state: z.string().trim().max(80).nullable().optional(),
      country: z.string().trim().max(80).nullable().optional(),
    })
    .optional(),
  coordinates: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  phone: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().email('Enter a valid email address').max(160).nullable().optional().or(z.literal('')),
  website: z.string().trim().url('Enter a full link starting with https://').max(240).nullable().optional().or(z.literal('')),
  hours: z.record(z.string(), z.any()).optional(),
  offersDelivery: z.boolean().optional(),
  offersPickup: z.boolean().optional(),
  coldChain: z.boolean().optional(),
  priceLevel: z.number().int().min(1).max(3).optional(),
  isActive: z.boolean().optional(),
  isVerified: z.boolean().optional(),
});

export const blank = (value: string | null | undefined) => (value ? value : null);


router.patch('/stores/:id', validateBody(store_schema.partial()), (req, res) => {
  const current = db.prepare('SELECT * FROM stores WHERE id = ?').get(req.params.id) as StoreRow | undefined;
  if (!current) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  const body = req.body as Partial<z.infer<typeof store_schema>>;
  const next = {
    name: body.name ?? current.name,
    description: body.description === undefined ? current.description : blank(body.description),
    store_type: body.storeType ?? current.store_type,
    street: body.address && 'street' in body.address ? blank(body.address.street) : current.address_street,
    city: body.address && 'city' in body.address ? blank(body.address.city) : current.address_city,
    state: body.address && 'state' in body.address ? blank(body.address.state) : current.address_state,
    country: body.address && 'country' in body.address ? blank(body.address.country) : current.address_country,
    lat: body.coordinates?.lat ?? current.lat,
    lng: body.coordinates?.lng ?? current.lng,
    phone: body.phone === undefined ? current.phone : blank(body.phone),
    email: body.email === undefined ? current.email : blank(body.email),
    website: body.website === undefined ? current.website : blank(body.website),
    hours: body.hours === undefined ? current.hours : JSON.stringify(normalize_hours(body.hours)),
    delivery: body.offersDelivery === undefined ? current.offers_delivery : body.offersDelivery ? 1 : 0,
    pickup: body.offersPickup === undefined ? current.offers_pickup : body.offersPickup ? 1 : 0,
    cold_chain: body.coldChain === undefined ? current.cold_chain : body.coldChain ? 1 : 0,
    price_level: body.priceLevel ?? current.price_level,
    active: body.isActive === undefined ? current.is_active : body.isActive ? 1 : 0,
    verified: body.isVerified === undefined ? current.is_verified : body.isVerified ? 1 : 0,
  };
  db.prepare(`
    UPDATE stores SET name = ?, description = ?, store_type = ?, address_street = ?, address_city = ?, address_state = ?, address_country = ?, lat = ?, lng = ?,
      phone = ?, email = ?, website = ?, hours = ?, offers_delivery = ?, offers_pickup = ?, cold_chain = ?, price_level = ?, is_active = ?, is_verified = ?,
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(next.name, next.description, next.store_type, next.street, next.city, next.state, next.country, next.lat, next.lng, next.phone, next.email, next.website, next.hours,
    next.delivery, next.pickup, next.cold_chain, next.price_level, next.active, next.verified, current.id);
  res.json({ data: map_store(db.prepare('SELECT * FROM stores WHERE id = ?').get(current.id) as StoreRow) });
});

router.post('/stores/:id/image', store_image_upload, (req, res) => {
  if (!req.file) throw new AppError('NO_FILE', 'Choose an image to upload', 400);
  const current = db.prepare('SELECT image_url FROM stores WHERE id = ?').get(req.params.id) as { image_url: string | null } | undefined;
  if (!current) {
    remove_upload(`/uploads/stores/${req.file.filename}`);
    throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  }
  remove_upload(current.image_url);
  db.prepare('UPDATE stores SET image_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(`/uploads/stores/${req.file.filename}`, req.params.id);
  res.json({ data: map_store(db.prepare('SELECT * FROM stores WHERE id = ?').get(req.params.id) as StoreRow) });
});

router.delete('/stores/:id/image', (req, res) => {
  const current = db.prepare('SELECT image_url FROM stores WHERE id = ?').get(req.params.id) as { image_url: string | null } | undefined;
  if (!current) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  remove_upload(current.image_url);
  db.prepare('UPDATE stores SET image_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
  res.json({ data: map_store(db.prepare('SELECT * FROM stores WHERE id = ?').get(req.params.id) as StoreRow) });
});

const product_schema = z.object({
  storeId: z.string().min(1),
  categoryId: z.string().min(1),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  brand: z.string().trim().max(80).nullable().optional(),
  price: z.number().min(0, 'Price cannot be negative').max(1000000),
  sizeLabel: z.string().trim().max(60).nullable().optional(),
  quantity: z.number().int().min(0, 'Quantity cannot be negative').max(100000),
  tags: z.array(z.enum(PET_TAGS as [string, ...string[]])).max(PET_TAGS.length).optional(),
});

function product_by_id(id: string) {
  return db.prepare('SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?').get(id) as ProductRow | undefined;
}

router.post('/products', validateBody(product_schema), (req, res) => {
  const body = req.body as z.infer<typeof product_schema>;
  if (!db.prepare('SELECT 1 FROM stores WHERE id = ?').get(body.storeId)) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(body.categoryId)) throw new AppError('CATEGORY_NOT_FOUND', 'Category not found', 404);
  const id = uuidv4();
  db.prepare('INSERT INTO products (id, store_id, category_id, name, brand, price, size_label, quantity, in_stock, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, body.storeId, body.categoryId, body.name, blank(body.brand), body.price, blank(body.sizeLabel), body.quantity, body.quantity > 0 ? 1 : 0, JSON.stringify(body.tags ?? []),
  );
  res.status(201).json({ data: map_product(product_by_id(id)!) });
});

router.patch('/products/:id', validateBody(product_schema.omit({ storeId: true }).partial()), (req, res) => {
  const current = product_by_id(req.params.id as string);
  if (!current) throw new AppError('PRODUCT_NOT_FOUND', 'Product not found', 404);
  const body = req.body as Partial<z.infer<typeof product_schema>>;
  if (body.categoryId && !db.prepare('SELECT 1 FROM categories WHERE id = ?').get(body.categoryId)) throw new AppError('CATEGORY_NOT_FOUND', 'Category not found', 404);
  const quantity = body.quantity ?? current.quantity;
  db.prepare('UPDATE products SET category_id = ?, name = ?, brand = ?, price = ?, size_label = ?, quantity = ?, in_stock = ?, tags = ? WHERE id = ?').run(
    body.categoryId ?? current.category_id,
    body.name ?? current.name,
    body.brand === undefined ? current.brand : blank(body.brand),
    body.price ?? current.price,
    body.sizeLabel === undefined ? current.size_label : blank(body.sizeLabel),
    quantity,
    quantity > 0 ? 1 : 0,
    body.tags === undefined ? current.tags : JSON.stringify(body.tags),
    current.id,
  );
  res.json({ data: map_product(product_by_id(current.id)!) });
});

router.delete('/products/:id', (req, res) => {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (result.changes === 0) throw new AppError('PRODUCT_NOT_FOUND', 'Product not found', 404);
  res.json({ ok: true });
});

export default router;
