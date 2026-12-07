import type { z } from 'zod';
import { db } from '../../infrastructure/database/database_connection.js';
import { conflict, not_found, validation_error } from '../../core/errors/app_error.js';
import { WEEKDAYS, type Specialty, type Weekday } from '../../shared/constants/domain_constants.js';
import { time_to_minutes } from '../../shared/utils/date_utils.js';
import { local_today } from '../../shared/utils/local_time.js';
import { hash_password } from '../../shared/utils/password_utils.js';
import { assert_account_free, insert_user } from '../authentication/authentication_service.js';
import type { doctor_create_schema, doctor_update_schema } from './doctors_schema.js';

export interface DoctorRow {
  id: number;
  full_name: string;
  specialty: Specialty;
  room: string | null;
  consult_fee_minor: number;
  note: string | null;
  schedule_days: string;
  start_time: string;
  end_time: string;
  is_active: number;
}

export function doctor_code(id: number): string {
  return `DR${id}`;
}

export function days_of(row: DoctorRow): Weekday[] {
  return row.schedule_days.split(',').filter((day): day is Weekday => (WEEKDAYS as readonly string[]).includes(day));
}

export function is_on_duty_today(row: DoctorRow): boolean {
  return row.is_active === 1 && days_of(row).includes(local_today().weekday);
}

export function waiting_count(doctor_id: number): number {
  return (db.prepare("SELECT COUNT(*) AS total FROM consults WHERE doctor_id = ? AND status IN ('waiting', 'serving')").get(doctor_id) as { total: number }).total;
}

export function doctor_view(row: DoctorRow) {
  return {
    id: row.id,
    code: doctor_code(row.id),
    full_name: row.full_name,
    specialty: row.specialty,
    room: row.room,
    consult_fee_minor: row.consult_fee_minor,
    note: row.note,
    schedule_days: days_of(row),
    start_time: row.start_time,
    end_time: row.end_time,
    is_active: row.is_active === 1,
    on_duty_today: is_on_duty_today(row),
    waiting_count: waiting_count(row.id),
    has_login: Boolean(db.prepare('SELECT 1 FROM users WHERE doctor_id = ?').get(row.id)),
  };
}

export function get_doctor_row(id: number): DoctorRow {
  const row = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id) as DoctorRow | undefined;
  if (!row) throw not_found('This doctor was not found.');
  return row;
}

export function list_doctors() {
  const rows = db.prepare('SELECT * FROM doctors ORDER BY id').all() as DoctorRow[];
  return { items: rows.map(doctor_view) };
}

function assert_times(start_time: string, end_time: string): void {
  if (time_to_minutes(end_time) <= time_to_minutes(start_time)) {
    throw validation_error('The end time must be after the start time.', { end_time: 'Pick a time after the start time' });
  }
}

export async function create_doctor(input: z.infer<typeof doctor_create_schema>) {
  assert_times(input.start_time, input.end_time);
  if (input.account) assert_account_free(input.account.username, input.account.email);
  const password_hash = input.account ? await hash_password(input.account.password) : '';
  const id = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO doctors (full_name, specialty, room, consult_fee_minor, note, schedule_days, start_time, end_time, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.full_name,
        input.specialty,
        input.room ?? null,
        input.consult_fee_minor,
        input.note ?? null,
        input.schedule_days.join(','),
        input.start_time,
        input.end_time,
        input.is_active ? 1 : 0,
      );
    const doctor_id = Number(result.lastInsertRowid);
    if (input.account) {
      insert_user({
        username: input.account.username,
        email: input.account.email,
        password_hash,
        full_name: input.full_name,
        role: 'doctor',
        doctor_id,
      });
    }
    return doctor_id;
  })();
  return doctor_view(get_doctor_row(id));
}

export function update_doctor(id: number, input: z.infer<typeof doctor_update_schema>) {
  const existing = get_doctor_row(id);
  assert_times(input.start_time ?? existing.start_time, input.end_time ?? existing.end_time);
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  const map: Record<string, string | number | null | undefined> = {
    full_name: input.full_name,
    specialty: input.specialty,
    room: input.room,
    consult_fee_minor: input.consult_fee_minor,
    note: input.note,
    schedule_days: input.schedule_days ? input.schedule_days.join(',') : undefined,
    start_time: input.start_time,
    end_time: input.end_time,
    is_active: input.is_active === undefined ? undefined : input.is_active ? 1 : 0,
  };
  for (const [column, value] of Object.entries(map)) {
    if (value === undefined) continue;
    sets.push(`${column} = ?`);
    params.push(value);
  }
  if (sets.length) {
    db.transaction(() => {
      db.prepare(`UPDATE doctors SET ${sets.join(', ')} WHERE id = ?`).run(...params, id);
      if (input.full_name) db.prepare('UPDATE users SET full_name = ? WHERE doctor_id = ?').run(input.full_name, id);
      if (input.is_active !== undefined) db.prepare('UPDATE users SET is_active = ? WHERE doctor_id = ?').run(input.is_active ? 1 : 0, id);
    })();
  }
  return doctor_view(get_doctor_row(id));
}

export function delete_doctor(id: number): void {
  get_doctor_row(id);
  if (db.prepare('SELECT 1 FROM consults WHERE doctor_id = ? LIMIT 1').get(id)) {
    throw conflict('This doctor has patient history. Turn the doctor off instead.');
  }
  db.prepare('DELETE FROM doctors WHERE id = ?').run(id);
}
