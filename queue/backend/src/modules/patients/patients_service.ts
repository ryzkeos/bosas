import type { z } from 'zod';
import { db, next_counter } from '../../infrastructure/database/database_connection.js';
import { conflict, not_found, validation_error } from '../../core/errors/app_error.js';
import type { AuthUser } from '../../core/middleware/authentication_middleware.js';
import { specialty_of_complaint, type ConsultStatus, type PatientStatus } from '../../shared/constants/domain_constants.js';
import { local_today, pad } from '../../shared/utils/local_time.js';
import { doctor_code, is_on_duty_today, waiting_count, type DoctorRow } from '../doctors/doctors_service.js';
import type { patient_create_schema, patients_query_schema } from './patients_schema.js';

export interface PatientRow {
  id: number;
  ticket_date: string;
  ticket_seq: number;
  patient_number: string;
  full_name: string;
  philhealth_number: string | null;
  contact_number: string;
  address: string;
  status: PatientStatus;
  registered_at: string;
  paid_at: string | null;
  done_at: string | null;
}

interface ConsultRow {
  id: number;
  doctor_id: number;
  complaint: string;
  fee_minor: number;
  status: ConsultStatus;
  doctor_name: string;
  room: string | null;
  specialty: string;
  position: number | null;
}

export function consults_for(patient_id: number) {
  const rows = db
    .prepare(
      `SELECT c.id, c.doctor_id, c.complaint, c.fee_minor, c.status, d.full_name AS doctor_name, d.room, d.specialty,
         CASE WHEN c.status = 'waiting' THEN
           (SELECT COUNT(*) FROM consults w WHERE w.doctor_id = c.doctor_id AND w.status = 'waiting' AND w.queued_seq <= c.queued_seq)
         END AS position
       FROM consults c JOIN doctors d ON d.id = c.doctor_id
       WHERE c.patient_id = ? AND c.status != 'cancelled' ORDER BY c.id`,
    )
    .all(patient_id) as ConsultRow[];
  return rows.map((row) => ({
    id: row.id,
    doctor_id: row.doctor_id,
    doctor_code: doctor_code(row.doctor_id),
    doctor_name: row.doctor_name,
    room: row.room,
    specialty: row.specialty,
    complaint: row.complaint,
    fee_minor: row.fee_minor,
    status: row.status,
    position: row.position,
  }));
}

export function patient_view(row: PatientRow) {
  const consults = consults_for(row.id);
  return {
    id: row.id,
    number: row.patient_number,
    full_name: row.full_name,
    philhealth_number: row.philhealth_number,
    contact_number: row.contact_number,
    address: row.address,
    status: row.status,
    registered_at: row.registered_at,
    paid_at: row.paid_at,
    done_at: row.done_at,
    total_minor: consults.reduce((sum, consult) => sum + consult.fee_minor, 0),
    consults,
  };
}

export function get_patient_row(id: number): PatientRow {
  const row = db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as PatientRow | undefined;
  if (!row) throw not_found('This patient was not found.');
  return row;
}

function pick_doctor(complaint: string, requested_id: number | null | undefined): DoctorRow {
  const specialty = specialty_of_complaint(complaint);
  if (!specialty) throw validation_error('This complaint is not known.', { consults: 'Pick a complaint from the list' });
  const candidates = (db.prepare('SELECT * FROM doctors WHERE is_active = 1 AND specialty = ? ORDER BY id').all(specialty) as DoctorRow[]).filter(is_on_duty_today);
  if (requested_id) {
    const chosen = candidates.find((doctor) => doctor.id === requested_id);
    if (!chosen) throw validation_error('This doctor is not on duty today for this complaint.', { consults: 'Pick a doctor who is on duty' });
    return chosen;
  }
  const best = candidates
    .map((doctor) => ({ doctor, waiting: waiting_count(doctor.id) }))
    .sort((a, b) => a.waiting - b.waiting || a.doctor.id - b.doctor.id)[0];
  if (!best) throw conflict(`No ${specialty} doctor is on duty today.`, { consults: `No ${specialty} doctor is on duty today` });
  return best.doctor;
}

export function create_patient(input: z.infer<typeof patient_create_schema>, user: AuthUser) {
  const grouped = new Map<number, { doctor: DoctorRow; complaints: string[] }>();
  for (const line of input.consults) {
    const doctor = pick_doctor(line.complaint, line.doctor_id);
    const entry = grouped.get(doctor.id) ?? { doctor, complaints: [] };
    if (!entry.complaints.includes(line.complaint)) entry.complaints.push(line.complaint);
    grouped.set(doctor.id, entry);
  }
  const today = local_today().date;
  const id = db.transaction(() => {
    const seq = next_counter(`patient:${today}`);
    const result = db
      .prepare(
        `INSERT INTO patients (ticket_date, ticket_seq, patient_number, full_name, philhealth_number, contact_number, address, registered_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(today, seq, `E-${pad(seq, 3)}`, input.full_name, input.philhealth_number ?? null, input.contact_number, input.address, user.id);
    const patient_id = Number(result.lastInsertRowid);
    for (const { doctor, complaints } of grouped.values()) {
      db.prepare('INSERT INTO consults (patient_id, doctor_id, complaint, fee_minor) VALUES (?, ?, ?, ?)').run(
        patient_id,
        doctor.id,
        complaints.join(', '),
        doctor.consult_fee_minor,
      );
    }
    return patient_id;
  })();
  return patient_view(get_patient_row(id));
}

export function list_patients(query: z.infer<typeof patients_query_schema>) {
  const where = ['ticket_date = ?'];
  const params: (string | number)[] = [local_today().date];
  if (query.status) {
    where.push('status = ?');
    params.push(query.status);
  } else {
    where.push("status != 'cancelled'");
  }
  if (query.q) {
    where.push("(full_name LIKE ? ESCAPE '\\' OR patient_number LIKE ? ESCAPE '\\')");
    const like = `%${query.q.replace(/[%_]/g, (char) => `\\${char}`)}%`;
    params.push(like, like);
  }
  const rows = db.prepare(`SELECT * FROM patients WHERE ${where.join(' AND ')} ORDER BY ticket_seq`).all(...params) as PatientRow[];
  return { items: rows.map(patient_view) };
}

export function lookup_patient(text: string) {
  const digits = text.replace(/\D/g, '');
  if (!digits) throw validation_error('Type the patient number.', { number: 'Type the patient number' });
  const row = db.prepare('SELECT * FROM patients WHERE ticket_date = ? AND ticket_seq = ? AND status != \'cancelled\'').get(local_today().date, Number(digits)) as PatientRow | undefined;
  if (!row) throw not_found('No patient has this number today.');
  return patient_view(row);
}

export function cancel_patient(id: number) {
  const row = get_patient_row(id);
  if (row.status !== 'unpaid') throw conflict('Only a patient who has not paid can be cancelled.');
  db.transaction(() => {
    db.prepare("UPDATE patients SET status = 'cancelled' WHERE id = ?").run(id);
    db.prepare("UPDATE consults SET status = 'cancelled' WHERE patient_id = ?").run(id);
  })();
}
