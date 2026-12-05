import { db } from './database.js';
import type { Queue, Song, SongInput, User } from './types.js';

const now = () => new Date().toISOString();

export function find_user_by_id(id: number): User | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as User | undefined;
}

export function find_user_by_email(email: string): User | undefined {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as unknown as User | undefined;
}

export function insert_user(email: string, name: string, password_hash: string): User {
  const result = db
    .prepare('INSERT INTO users (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .run(email, name, password_hash, now());
  return find_user_by_id(Number(result.lastInsertRowid))!;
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
