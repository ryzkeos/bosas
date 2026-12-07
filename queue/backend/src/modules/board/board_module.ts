import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '../../infrastructure/database/database_connection.js';
import { require_user } from '../../core/middleware/authentication_middleware.js';
import { local_today } from '../../shared/utils/local_time.js';
import { parse_input } from '../../shared/validators/common_schema.js';
import { doctor_code, is_on_duty_today, type DoctorRow } from '../doctors/doctors_service.js';

function count(sql: string, ...params: (string | number)[]): number {
  return (db.prepare(sql).get(...params) as { total: number }).total;
}

export function board_view() {
  const today = local_today().date;
  const doctors = (db.prepare('SELECT * FROM doctors WHERE is_active = 1 ORDER BY id').all() as DoctorRow[]).map((doctor) => {
    const serving = db
      .prepare("SELECT p.patient_number FROM consults c JOIN patients p ON p.id = c.patient_id WHERE c.doctor_id = ? AND c.status = 'serving' LIMIT 1")
      .get(doctor.id) as { patient_number: string } | undefined;
    const next = db
      .prepare("SELECT p.patient_number FROM consults c JOIN patients p ON p.id = c.patient_id WHERE c.doctor_id = ? AND c.status = 'waiting' ORDER BY c.queued_seq LIMIT 3")
      .all(doctor.id) as { patient_number: string }[];
    return {
      id: doctor.id,
      code: doctor_code(doctor.id),
      full_name: doctor.full_name,
      specialty: doctor.specialty,
      room: doctor.room,
      on_duty: is_on_duty_today(doctor),
      now_serving: serving?.patient_number ?? null,
      next: next.map((row) => row.patient_number),
      waiting: count("SELECT COUNT(*) AS total FROM consults WHERE doctor_id = ? AND status = 'waiting'", doctor.id),
    };
  });
  const done = db.prepare("SELECT patient_number FROM patients WHERE ticket_date = ? AND status = 'done' ORDER BY done_at DESC LIMIT 10").all(today) as { patient_number: string }[];
  const on_process = db.prepare("SELECT patient_number FROM patients WHERE ticket_date = ? AND status = 'on_process' ORDER BY id").all(today) as { patient_number: string }[];
  return {
    updated_at: new Date().toISOString(),
    doctors,
    on_process: on_process.map((row) => row.patient_number),
    done_recent: done.map((row) => row.patient_number),
  };
}

export function stats_view() {
  const today = local_today().date;
  const patients = (status: string) => count('SELECT COUNT(*) AS total FROM patients WHERE ticket_date = ? AND status = ?', today, status);
  return {
    registered: count("SELECT COUNT(*) AS total FROM patients WHERE ticket_date = ? AND status != 'cancelled'", today),
    unpaid: patients('unpaid'),
    on_process: patients('on_process'),
    done: patients('done'),
    waiting: count("SELECT COUNT(*) AS total FROM consults WHERE status = 'waiting'"),
    serving: count("SELECT COUNT(*) AS total FROM consults WHERE status = 'serving'"),
  };
}

const log_query_schema = z.object({ doctor_id: z.coerce.number().int().positive().optional() });

export async function board_routes(app: FastifyInstance): Promise<void> {
  app.get('/board', async () => board_view());

  app.get('/stats', async (request) => {
    require_user(request);
    return stats_view();
  });

  app.get('/log', async (request) => {
    const user = require_user(request);
    const query = parse_input(log_query_schema, request.query);
    const doctor_id = user.role === 'doctor' ? user.doctor_id : (query.doctor_id ?? null);
    const rows = db
      .prepare(`SELECT id, at, action, text, doctor_id FROM operation_log ${doctor_id ? 'WHERE doctor_id = ?' : ''} ORDER BY id DESC LIMIT 40`)
      .all(...(doctor_id ? [doctor_id] : [])) as { id: number; at: string; action: string; text: string; doctor_id: number | null }[];
    return { items: rows.map((row) => ({ ...row, doctor_code: row.doctor_id ? doctor_code(row.doctor_id) : null })) };
  });
}
