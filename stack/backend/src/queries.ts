import { db, type Params } from './database.js';
import type { Category, Inclusion, PublicUser, Theme, User } from './types.js';

function all<T>(sql: string, ...params: Params): T[] {
  return db.prepare(sql).all(...params) as unknown as T[];
}

function one<T>(sql: string, ...params: Params): T | undefined {
  return db.prepare(sql).get(...params) as unknown as T | undefined;
}

function exec(sql: string, ...params: Params): void {
  db.prepare(sql).run(...params);
}

const category_cols = 'id, name, description, image_url';
const theme_cols = 'id, category_id, name, description, image_url';
const inclusion_cols = 'id, theme_id, name, unit, price_php, description, image_url';
const prefixed = (cols: string, alias: string) => cols.split(', ').map((c) => `${alias}.${c}`).join(', ');

export type CategoryListItem = Category & { theme_count: number; inclusion_count: number };
export type ThemeListItem = Theme & { inclusion_count: number };
export type BoardInclusion = Inclusion & { theme_name: string; category_id: string; category_name: string };

export function list_categories(): CategoryListItem[] {
  return all(
    `SELECT c.id, c.name, c.description, c.image_url,
       (SELECT COUNT(*) FROM themes t WHERE t.category_id = c.id) AS theme_count,
       (SELECT COUNT(*) FROM inclusions i JOIN themes t ON t.id = i.theme_id WHERE t.category_id = c.id) AS inclusion_count
     FROM categories c ORDER BY c.name COLLATE NOCASE`,
  );
}

export const get_category = (id: string): Category | undefined => one(`SELECT ${category_cols} FROM categories WHERE id = ?`, id);
export const find_category_by_name = (name: string): Category | undefined => one(`SELECT ${category_cols} FROM categories WHERE name = ?`, name);
export const insert_category = (c: Category): void =>
  exec(`INSERT INTO categories (${category_cols}) VALUES (?, ?, ?, ?)`, c.id, c.name, c.description, c.image_url);
export const update_category = (id: string, f: Omit<Category, 'id'>): void =>
  exec('UPDATE categories SET name = ?, description = ?, image_url = ? WHERE id = ?', f.name, f.description, f.image_url, id);
export const delete_category = (id: string): void => exec('DELETE FROM categories WHERE id = ?', id);

export function list_themes_in_category(category_id: string): ThemeListItem[] {
  return all(
    `SELECT ${prefixed(theme_cols, 't')}, (SELECT COUNT(*) FROM inclusions i WHERE i.theme_id = t.id) AS inclusion_count
     FROM themes t WHERE t.category_id = ? ORDER BY t.name COLLATE NOCASE`,
    category_id,
  );
}

export const get_theme = (id: string): Theme | undefined => one(`SELECT ${theme_cols} FROM themes WHERE id = ?`, id);
export const find_theme_by_name = (category_id: string, name: string): Theme | undefined =>
  one(`SELECT ${theme_cols} FROM themes WHERE category_id = ? AND name = ?`, category_id, name);
export const insert_theme = (t: Theme): void =>
  exec(`INSERT INTO themes (${theme_cols}) VALUES (?, ?, ?, ?, ?)`, t.id, t.category_id, t.name, t.description, t.image_url);
export const update_theme = (id: string, f: Omit<Theme, 'id'>): void =>
  exec('UPDATE themes SET category_id = ?, name = ?, description = ?, image_url = ? WHERE id = ?', f.category_id, f.name, f.description, f.image_url, id);
export const delete_theme = (id: string): void => exec('DELETE FROM themes WHERE id = ?', id);

export const list_inclusions_of_theme = (theme_id: string): Inclusion[] =>
  all(`SELECT ${inclusion_cols} FROM inclusions WHERE theme_id = ? ORDER BY name COLLATE NOCASE`, theme_id);
export const get_inclusion = (id: string): Inclusion | undefined => one(`SELECT ${inclusion_cols} FROM inclusions WHERE id = ?`, id);
export const find_inclusion_by_name = (theme_id: string, name: string): Inclusion | undefined =>
  one(`SELECT ${inclusion_cols} FROM inclusions WHERE theme_id = ? AND name = ?`, theme_id, name);
export const insert_inclusion = (i: Inclusion): void =>
  exec(`INSERT INTO inclusions (${inclusion_cols}) VALUES (?, ?, ?, ?, ?, ?, ?)`, i.id, i.theme_id, i.name, i.unit, i.price_php, i.description, i.image_url);
export const update_inclusion = (id: string, f: Omit<Inclusion, 'id'>): void =>
  exec('UPDATE inclusions SET theme_id = ?, name = ?, unit = ?, price_php = ?, description = ?, image_url = ? WHERE id = ?', f.theme_id, f.name, f.unit, f.price_php, f.description, f.image_url, id);
export const delete_inclusion = (id: string): void => exec('DELETE FROM inclusions WHERE id = ?', id);

const board_sql = `SELECT ${prefixed(inclusion_cols, 'i')}, t.name AS theme_name, c.id AS category_id, c.name AS category_name
  FROM inclusions i JOIN themes t ON t.id = i.theme_id JOIN categories c ON c.id = t.category_id`;

export const list_board_inclusions = (): BoardInclusion[] =>
  all(`${board_sql} ORDER BY c.name COLLATE NOCASE, t.name COLLATE NOCASE, i.name COLLATE NOCASE`);

export function list_inclusions_by_ids(ids: string[]): BoardInclusion[] {
  if (ids.length === 0) return [];
  return all(`${board_sql} WHERE i.id IN (${ids.map(() => '?').join(', ')}) ORDER BY c.name COLLATE NOCASE, t.name COLLATE NOCASE, i.name COLLATE NOCASE`, ...ids);
}

export function like_pattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

export interface SearchOptions {
  query: string;
  type: 'all' | 'categories' | 'themes' | 'inclusions';
  category_id: string | null;
  limit: number;
}

export function search_all(o: SearchOptions) {
  const pattern = like_pattern(o.query);
  const want = (t: SearchOptions['type']) => o.type === 'all' || o.type === t;
  const esc = "ESCAPE '\\'";
  const scope = o.category_id ? 'AND c.id = ?' : '';
  const extra = o.category_id ? [o.category_id] : [];
  const categories = want('categories') && !o.category_id
    ? all<Category>(`SELECT ${category_cols} FROM categories WHERE name LIKE ? ${esc} OR description LIKE ? ${esc} ORDER BY name COLLATE NOCASE LIMIT ?`, pattern, pattern, o.limit)
    : [];
  const themes = want('themes')
    ? all<Theme & { category_name: string }>(
        `SELECT ${prefixed(theme_cols, 't')}, c.name AS category_name FROM themes t JOIN categories c ON c.id = t.category_id
         WHERE (t.name LIKE ? ${esc} OR t.description LIKE ? ${esc}) ${scope} ORDER BY t.name COLLATE NOCASE LIMIT ?`,
        pattern, pattern, ...extra, o.limit,
      )
    : [];
  const inclusions = want('inclusions')
    ? all<BoardInclusion>(
        `${board_sql} WHERE (i.name LIKE ? ${esc} OR i.description LIKE ? ${esc} OR t.name LIKE ? ${esc}) ${scope} ORDER BY i.name COLLATE NOCASE LIMIT ?`,
        pattern, pattern, pattern, ...extra, o.limit,
      )
    : [];
  return { categories, themes, inclusions };
}

export function list_users(): PublicUser[] {
  return all('SELECT id, email, name, avatar_url, role, created_at FROM users ORDER BY created_at, email');
}

export function find_user_by_email(email: string): User | undefined {
  return one('SELECT id, email, name, avatar_url, password_hash, role, created_at FROM users WHERE email = ?', email);
}

export function find_user_by_id(id: string): User | undefined {
  return one('SELECT id, email, name, avatar_url, password_hash, role, created_at FROM users WHERE id = ?', id);
}

export function insert_user(user: User): void {
  exec(
    'INSERT INTO users (id, email, name, avatar_url, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    user.id,
    user.email,
    user.name ?? '',
    user.avatar_url ?? '',
    user.password_hash,
    user.role,
    user.created_at,
  );
}

export function update_user_info(id: string, name: string, email: string): void {
  exec('UPDATE users SET name = ?, email = ? WHERE id = ?', name, email, id);
}

export function set_user_avatar(id: string, avatar_url: string): void {
  exec('UPDATE users SET avatar_url = ? WHERE id = ?', avatar_url, id);
}

export function set_user_password(id: string, password_hash: string): void {
  exec('UPDATE users SET password_hash = ? WHERE id = ?', password_hash, id);
}

export function set_user_role(id: string, role: string): void {
  exec('UPDATE users SET role = ? WHERE id = ?', role, id);
}

export function delete_user(id: string): void {
  exec('DELETE FROM users WHERE id = ?', id);
}

export function count_admins(): number {
  return one<{ total: number }>("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'")?.total ?? 0;
}

export function count_rows(table: 'categories' | 'themes' | 'inclusions' | 'users'): number {
  return one<{ total: number }>(`SELECT COUNT(*) AS total FROM ${table}`)?.total ?? 0;
}

export const list_all_themes = (): ThemeListItem[] =>
  all(
    `SELECT ${prefixed(theme_cols, 't')}, (SELECT COUNT(*) FROM inclusions i WHERE i.theme_id = t.id) AS inclusion_count
     FROM themes t ORDER BY t.name COLLATE NOCASE`,
  );
