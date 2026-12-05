import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { db } from '../db/connection.js';
import { hashPassword } from '../utils/password.js';
import { CATEGORIES } from './catalog.js';

export async function seed_accounts() {
  const insert = db.prepare('INSERT INTO users (id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?)');
  const ensure = async (email: string, password: string, name: string, role: string) => {
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) return false;
    insert.run(uuidv4(), email, await hashPassword(password), name, role);
    return true;
  };
  const admin = await ensure(config.seedAdmin.email, config.seedAdmin.password, config.seedAdmin.name, 'admin');
  const buyer = await ensure(config.seedBuyer.email, config.seedBuyer.password, config.seedBuyer.name, 'buyer');
  const seller = await ensure(config.seedSeller.email, config.seedSeller.password, config.seedSeller.name, 'seller');
  return { admin, buyer, seller };
}

export function seed_categories() {
  const insert = db.prepare('INSERT OR IGNORE INTO categories (id, slug, name, icon, sort_order) VALUES (?, ?, ?, ?, ?)');
  db.transaction(() => {
    CATEGORIES.forEach((category, index) => insert.run(`cat_${category.slug}`, category.slug, category.name, category.icon, index));
  })();
  return CATEGORIES.length;
}

export function assign_demo_seller() {
  const seller = db.prepare('SELECT id FROM users WHERE email = ?').get(config.seedSeller.email) as { id: string } | undefined;
  if (!seller) return false;
  if (db.prepare('SELECT 1 FROM stores WHERE owner_id = ?').get(seller.id)) return false;
  const store = db.prepare("SELECT id FROM stores WHERE owner_id IS NULL AND store_type = 'pet_shop' ORDER BY name LIMIT 1").get() as { id: string } | undefined
    ?? db.prepare('SELECT id FROM stores WHERE owner_id IS NULL ORDER BY name LIMIT 1').get() as { id: string } | undefined;
  if (!store) return false;
  db.prepare('UPDATE stores SET owner_id = ? WHERE id = ?').run(seller.id, store.id);
  return true;
}
