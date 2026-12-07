import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { default_catalog } from './catalog_defaults.js';
import { database_file } from './paths.js';

const sql_text = (value: string): string => `'${value.replace(/'/g, "''")}'`;
const catalog_stamp = new Date().toISOString();
const catalog_seed = default_catalog
  .flatMap(([genre, artist, titles]) => titles.map((title) => `INSERT INTO catalog_songs (title, artist, genre, created_at) VALUES (${sql_text(title)}, ${sql_text(artist)}, '${genre}', '${catalog_stamp}');`))
  .join('\n  ');

const migrations: string[] = [
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE queues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL COLLATE NOCASE,
    head_id INTEGER,
    length INTEGER NOT NULL DEFAULT 0 CHECK (length >= 0),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE songs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    queue_id INTEGER NOT NULL REFERENCES queues(id) ON DELETE CASCADE,
    next_id INTEGER,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    genre TEXT NOT NULL CHECK (genre IN ('opm', 'pop', 'rock', 'ballad', 'rnb', 'classic')),
    singer TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX idx_songs_queue ON songs(queue_id);
  `,
  `
  ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user'));
  UPDATE users SET role = 'admin';
  CREATE TABLE activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    user_name TEXT NOT NULL,
    action TEXT NOT NULL,
    detail TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  `,
  `
  ALTER TABLE users ADD COLUMN active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1));
  ALTER TABLE users ADD COLUMN last_login_at TEXT;
  CREATE TABLE song_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    genre TEXT NOT NULL CHECK (genre IN ('opm', 'pop', 'rock', 'ballad', 'rnb', 'classic')),
    singer TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    resolved_at TEXT
  );
  CREATE INDEX idx_requests_user ON song_requests(user_id);
  CREATE INDEX idx_requests_status ON song_requests(status);
  CREATE INDEX idx_activity_action ON activity(action);
  `,
  `
  ALTER TABLE users ADD COLUMN avatar BLOB;
  ALTER TABLE users ADD COLUMN avatar_type TEXT;
  ALTER TABLE users ADD COLUMN avatar_updated_at TEXT;
  `,
  `
  CREATE TABLE catalog_songs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL COLLATE NOCASE,
    artist TEXT NOT NULL COLLATE NOCASE,
    genre TEXT NOT NULL CHECK (genre IN ('opm', 'pop', 'rock', 'ballad', 'rnb', 'classic')),
    created_at TEXT NOT NULL,
    UNIQUE (title, artist)
  );
  ${catalog_seed}
  `,
];

if (database_file !== ':memory:') mkdirSync(path.dirname(database_file), { recursive: true });

export const db = new DatabaseSync(database_file);
if (database_file !== ':memory:') db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
db.exec('PRAGMA busy_timeout = 5000');

export type Params = SQLInputValue[];

export function transaction<T>(work: () => T): T {
  db.exec('BEGIN');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function run_migrations(): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let version = row.user_version; version < migrations.length; version += 1) {
    transaction(() => {
      db.exec(migrations[version]!);
      db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

run_migrations();

export function close_database(): void {
  db.close();
}
