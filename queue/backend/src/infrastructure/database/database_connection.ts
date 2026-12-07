import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { ENV } from '../../config/environment.js';
import { SCHEMA_SQL } from './schema.js';

fs.mkdirSync(path.dirname(ENV.DATABASE_PATH), { recursive: true });

export const db = new Database(ENV.DATABASE_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(SCHEMA_SQL);

export function next_counter(name: string): number {
  const row = db
    .prepare(
      'INSERT INTO counters (name, last_seq) VALUES (?, 1) ON CONFLICT(name) DO UPDATE SET last_seq = last_seq + 1 RETURNING last_seq',
    )
    .get(name) as { last_seq: number };
  return row.last_seq;
}

export function write_log(
  action: string,
  text: string,
  refs: { user_id?: number | null; doctor_id?: number | null; patient_id?: number | null; consult_id?: number | null },
): void {
  db.prepare('INSERT INTO operation_log (action, text, user_id, doctor_id, patient_id, consult_id) VALUES (?, ?, ?, ?, ?, ?)').run(
    action,
    text,
    refs.user_id ?? null,
    refs.doctor_id ?? null,
    refs.patient_id ?? null,
    refs.consult_id ?? null,
  );
}
