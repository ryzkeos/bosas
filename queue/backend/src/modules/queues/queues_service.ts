import { db, write_log } from '../../infrastructure/database/database_connection.js';
import { conflict, forbidden, not_found } from '../../core/errors/app_error.js';
import type { AuthUser } from '../../core/middleware/authentication_middleware.js';
import { Queue } from '../../shared/data_structures/queue.js';
import { doctor_code, doctor_view, get_doctor_row, type DoctorRow } from '../doctors/doctors_service.js';

interface LineEntry {
  consult_id: number;
  patient_id: number;
  patient_number: string;
  patient_name: string;
  complaint: string;
}

const ENTRY_SELECT = `
  SELECT c.id AS consult_id, c.patient_id, p.patient_number, p.full_name AS patient_name, c.complaint
  FROM consults c JOIN patients p ON p.id = c.patient_id`;

function load_line(doctor_id: number): Queue<LineEntry> {
  const rows = db.prepare(`${ENTRY_SELECT} WHERE c.doctor_id = ? AND c.status = 'waiting' ORDER BY c.queued_seq`).all(doctor_id) as LineEntry[];
  const line = new Queue<LineEntry>();
  for (const row of rows) line.enqueue(row);
  return line;
}

function serving_entry(doctor_id: number): LineEntry | null {
  return (db.prepare(`${ENTRY_SELECT} WHERE c.doctor_id = ? AND c.status = 'serving' LIMIT 1`).get(doctor_id) as LineEntry | undefined) ?? null;
}

function is_serving_elsewhere(patient_id: number): boolean {
  return Boolean(db.prepare("SELECT 1 FROM consults WHERE patient_id = ? AND status = 'serving'").get(patient_id));
}

export function line_view(doctor: DoctorRow) {
  const waiting = load_line(doctor.id).to_array();
  return {
    doctor: doctor_view(doctor),
    serving: serving_entry(doctor.id),
    waiting: waiting.map((entry, index) => ({ ...entry, position: index + 1, is_front: index === 0, is_rear: index === waiting.length - 1 })),
    size: waiting.length,
    is_empty: waiting.length === 0,
  };
}

export function all_lines(user: AuthUser) {
  const rows = (db.prepare('SELECT * FROM doctors WHERE is_active = 1 ORDER BY id').all() as DoctorRow[]).filter(
    (row) => user.role !== 'doctor' || row.id === user.doctor_id,
  );
  return { items: rows.map(line_view) };
}

function assert_can_operate(user: AuthUser, doctor_id: number): void {
  if (user.role === 'admin' || (user.role === 'doctor' && user.doctor_id === doctor_id)) return;
  throw forbidden('Only this doctor or the admin can run this line.');
}

export function call_next(doctor_id: number, user: AuthUser) {
  assert_can_operate(user, doctor_id);
  const doctor = get_doctor_row(doctor_id);
  const current = serving_entry(doctor_id);
  if (current) throw conflict(`Finish ${current.patient_number} before calling the next patient.`);
  const line = load_line(doctor_id);
  if (line.is_empty()) throw not_found('No patients are waiting.');
  const chosen = line.dequeue_first_match((entry) => !is_serving_elsewhere(entry.patient_id));
  if (!chosen) throw conflict('The waiting patients are with another doctor right now. Try again soon.');
  db.transaction(() => {
    db.prepare("UPDATE consults SET status = 'serving', called_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(chosen.consult_id);
    write_log('DEQUEUE', `DEQUEUE ${chosen.patient_number} ${chosen.patient_name} from the front of ${doctor_code(doctor_id)}`, {
      user_id: user.id,
      doctor_id,
      patient_id: chosen.patient_id,
      consult_id: chosen.consult_id,
    });
  })();
  return line_view(doctor);
}

export function peek_next(doctor_id: number) {
  const doctor = get_doctor_row(doctor_id);
  const line = load_line(doctor_id);
  const next = line.to_array().find((entry) => !is_serving_elsewhere(entry.patient_id)) ?? null;
  return { next, line: line_view(doctor) };
}

export function finish_current(doctor_id: number, user: AuthUser) {
  assert_can_operate(user, doctor_id);
  const doctor = get_doctor_row(doctor_id);
  const current = serving_entry(doctor_id);
  if (!current) throw not_found('No patient is being served.');
  db.transaction(() => {
    db.prepare("UPDATE consults SET status = 'done', done_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(current.consult_id);
    write_log('DONE', `DONE ${current.patient_number} ${current.patient_name} with ${doctor_code(doctor_id)}`, {
      user_id: user.id,
      doctor_id,
      patient_id: current.patient_id,
      consult_id: current.consult_id,
    });
    const open = db.prepare("SELECT 1 FROM consults WHERE patient_id = ? AND status IN ('unpaid', 'waiting', 'serving')").get(current.patient_id);
    if (!open) db.prepare("UPDATE patients SET status = 'done', done_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(current.patient_id);
  })();
  return line_view(doctor);
}
