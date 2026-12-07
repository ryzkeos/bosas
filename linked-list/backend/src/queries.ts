import { db, type Params } from './database.js';
import type { Activity, ActivityFilter, CatalogInput, CatalogSong, Queue, RequestStatus, Role, Song, SongInput, SongRequest, User } from './types.js';

const now = () => new Date().toISOString();

export function list_catalog(): CatalogSong[] {
  return db.prepare('SELECT * FROM catalog_songs ORDER BY id').all() as unknown as CatalogSong[];
}

export function find_catalog_song(id: number): CatalogSong | undefined {
  return db.prepare('SELECT * FROM catalog_songs WHERE id = ?').get(id) as unknown as CatalogSong | undefined;
}

export function find_catalog_duplicate(title: string, artist: string): CatalogSong | undefined {
  return db.prepare('SELECT * FROM catalog_songs WHERE title = ? AND artist = ?').get(title, artist) as unknown as CatalogSong | undefined;
}

export function insert_catalog_song(input: CatalogInput): CatalogSong {
  const result = db.prepare('INSERT INTO catalog_songs (title, artist, genre, created_at) VALUES (?, ?, ?, ?)').run(input.title, input.artist, input.genre, now());
  return find_catalog_song(Number(result.lastInsertRowid))!;
}

export function delete_catalog_row(id: number): void {
  db.prepare('DELETE FROM catalog_songs WHERE id = ?').run(id);
}

export function find_user_by_id(id: number): User | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as User | undefined;
}

export function find_user_by_email(email: string): User | undefined {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as unknown as User | undefined;
}

export function insert_user(email: string, name: string, password_hash: string, role: Role = 'user'): User {
  const result = db
    .prepare('INSERT INTO users (email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(email, name, role, password_hash, now());
  return find_user_by_id(Number(result.lastInsertRowid))!;
}

export function list_users(): User[] {
  return db.prepare('SELECT * FROM users ORDER BY id').all() as unknown as User[];
}

export function set_user_role(id: number, role: Role): void {
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
}

export function delete_user_row(id: number): void {
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
}

export function count_admins(): number {
  return (db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND active = 1").get() as { total: number }).total;
}

export function insert_activity(user_id: number | null, user_name: string, action: string, detail = ''): void {
  db.prepare('INSERT INTO activity (user_id, user_name, action, detail, created_at) VALUES (?, ?, ?, ?, ?)').run(user_id, user_name, action, detail, now());
}

function activity_where(filter: ActivityFilter): { clause: string; values: Params } {
  const parts: string[] = [];
  const values: Params = [];
  if (filter.action) {
    parts.push('action = ?');
    values.push(filter.action);
  }
  if (filter.user_id !== undefined) {
    parts.push('user_id = ?');
    values.push(filter.user_id);
  }
  if (filter.search) {
    const like = `%${filter.search.replace(/[\\%_]/g, '\\$&')}%`;
    parts.push("(user_name LIKE ? ESCAPE '\\' OR detail LIKE ? ESCAPE '\\')");
    values.push(like, like);
  }
  return { clause: parts.length > 0 ? `WHERE ${parts.join(' AND ')}` : '', values };
}

export function list_activity(filter: ActivityFilter, limit: number, offset = 0): Activity[] {
  const { clause, values } = activity_where(filter);
  return db.prepare(`SELECT * FROM activity ${clause} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...values, limit, offset) as unknown as Activity[];
}

export function count_activity(filter: ActivityFilter): number {
  const { clause, values } = activity_where(filter);
  return (db.prepare(`SELECT COUNT(*) AS total FROM activity ${clause}`).get(...values) as { total: number }).total;
}

export function update_user_fields(id: number, fields: { name?: string; email?: string; active?: boolean }): void {
  const sets: string[] = [];
  const values: Params = [];
  if (fields.name !== undefined) {
    sets.push('name = ?');
    values.push(fields.name);
  }
  if (fields.email !== undefined) {
    sets.push('email = ?');
    values.push(fields.email);
  }
  if (fields.active !== undefined) {
    sets.push('active = ?');
    values.push(fields.active ? 1 : 0);
  }
  if (sets.length === 0) return;
  db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...values, id);
}

export function set_user_password(id: number, password_hash: string): void {
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(password_hash, id);
}

export function set_user_avatar(id: number, image: Uint8Array | null, type: string | null): void {
  db.prepare('UPDATE users SET avatar = ?, avatar_type = ?, avatar_updated_at = ? WHERE id = ?').run(image, type, image ? now() : null, id);
}

export function touch_last_login(id: number): void {
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now(), id);
}

export function insert_request(user_id: number, input: SongInput): SongRequest {
  const result = db
    .prepare('INSERT INTO song_requests (user_id, title, artist, genre, singer, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(user_id, input.title, input.artist, input.genre, input.singer, now());
  return find_request(Number(result.lastInsertRowid))!;
}

const request_select = 'SELECT r.*, u.name AS user_name FROM song_requests r JOIN users u ON u.id = r.user_id';

export function find_request(id: number): SongRequest | undefined {
  return db.prepare(`${request_select} WHERE r.id = ?`).get(id) as unknown as SongRequest | undefined;
}

export function list_requests(filter: { user_id?: number; status?: RequestStatus }, limit = 100): SongRequest[] {
  const parts: string[] = [];
  const values: Params = [];
  if (filter.user_id !== undefined) {
    parts.push('r.user_id = ?');
    values.push(filter.user_id);
  }
  if (filter.status) {
    parts.push('r.status = ?');
    values.push(filter.status);
  }
  const clause = parts.length > 0 ? `WHERE ${parts.join(' AND ')}` : '';
  return db.prepare(`${request_select} ${clause} ORDER BY r.id DESC LIMIT ?`).all(...values, limit) as unknown as SongRequest[];
}

export function count_requests_by_status(user_id?: number): Record<RequestStatus, number> {
  const rows = (user_id === undefined
    ? db.prepare('SELECT status, COUNT(*) AS total FROM song_requests GROUP BY status').all()
    : db.prepare('SELECT status, COUNT(*) AS total FROM song_requests WHERE user_id = ? GROUP BY status').all(user_id)) as { status: RequestStatus; total: number }[];
  const counts: Record<RequestStatus, number> = { pending: 0, approved: 0, rejected: 0, cancelled: 0 };
  for (const row of rows) counts[row.status] = row.total;
  return counts;
}

export function resolve_request(id: number, status: RequestStatus, note = ''): void {
  db.prepare('UPDATE song_requests SET status = ?, note = ?, resolved_at = ? WHERE id = ?').run(status, note, now(), id);
}

export function set_queue_title(id: number, title: string): void {
  db.prepare('UPDATE queues SET title = ?, updated_at = ? WHERE id = ?').run(title, now(), id);
}

export function clear_queue_songs(queue_id: number): number {
  const removed = db.prepare('DELETE FROM songs WHERE queue_id = ?').run(queue_id);
  set_head(queue_id, null);
  set_length(queue_id, 0);
  return Number(removed.changes);
}

export function count_users(): number {
  return (db.prepare('SELECT COUNT(*) AS total FROM users').get() as { total: number }).total;
}

export function first_queue(): Queue | undefined {
  return db.prepare('SELECT * FROM queues ORDER BY id LIMIT 1').get() as unknown as Queue | undefined;
}

export function count_queues(): number {
  return (db.prepare('SELECT COUNT(*) AS total FROM queues').get() as { total: number }).total;
}

export function find_queue(id: number): Queue | undefined {
  return db.prepare('SELECT * FROM queues WHERE id = ?').get(id) as unknown as Queue | undefined;
}

export function insert_queue(title: string): Queue {
  const stamp = now();
  const result = db.prepare('INSERT INTO queues (title, created_at, updated_at) VALUES (?, ?, ?)').run(title, stamp, stamp);
  return find_queue(Number(result.lastInsertRowid))!;
}

export function delete_queue(id: number): void {
  db.prepare('DELETE FROM queues WHERE id = ?').run(id);
}

export function set_head(queue_id: number, head_id: number | null): void {
  db.prepare('UPDATE queues SET head_id = ?, updated_at = ? WHERE id = ?').run(head_id, now(), queue_id);
}

export function set_length(queue_id: number, length: number): void {
  db.prepare('UPDATE queues SET length = ?, updated_at = ? WHERE id = ?').run(length, now(), queue_id);
}

export function find_song(id: number): Song | undefined {
  return db.prepare('SELECT * FROM songs WHERE id = ?').get(id) as unknown as Song | undefined;
}

export function list_queue_song_rows(queue_id: number): Song[] {
  return db.prepare('SELECT * FROM songs WHERE queue_id = ? ORDER BY id').all(queue_id) as unknown as Song[];
}

export function insert_song_row(queue_id: number, input: SongInput): Song {
  const stamp = now();
  const result = db
    .prepare(
      `INSERT INTO songs (queue_id, next_id, title, artist, genre, singer, created_at, updated_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?)`,
    )
    .run(queue_id, input.title, input.artist, input.genre, input.singer, stamp, stamp);
  return find_song(Number(result.lastInsertRowid))!;
}

export function set_next(id: number, next_id: number | null): void {
  db.prepare('UPDATE songs SET next_id = ? WHERE id = ?').run(next_id, id);
}

export function delete_song_row(id: number): void {
  db.prepare('DELETE FROM songs WHERE id = ?').run(id);
}
