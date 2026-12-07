import { db } from './database.js';
import type { Activity, Queue, Role, Song, SongInput, User } from './types.js';

const now = () => new Date().toISOString();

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
  return (db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'").get() as { total: number }).total;
}

export function insert_activity(user_id: number | null, user_name: string, action: string, detail = ''): void {
  db.prepare('INSERT INTO activity (user_id, user_name, action, detail, created_at) VALUES (?, ?, ?, ?, ?)').run(user_id, user_name, action, detail, now());
}

export function list_activity(limit: number): Activity[] {
  return db.prepare('SELECT * FROM activity ORDER BY id DESC LIMIT ?').all(limit) as unknown as Activity[];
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
