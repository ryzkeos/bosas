import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db, next_counter, write_log } from '../../infrastructure/database/database_connection.js';
import { conflict, not_found, validation_error } from '../../core/errors/app_error.js';
import { require_role, type AuthUser } from '../../core/middleware/authentication_middleware.js';
import { PAYMENT_METHODS } from '../../shared/constants/domain_constants.js';
import { local_today, pad } from '../../shared/utils/local_time.js';
import { id_number, optional_text, parse_id, parse_input } from '../../shared/validators/common_schema.js';
import { doctor_code } from '../doctors/doctors_service.js';
import { get_patient_row, patient_view } from '../patients/patients_service.js';

const payment_schema = z.object({
  patient_id: id_number('a patient'),
  method: z.enum(PAYMENT_METHODS, { errorMap: () => ({ message: 'Pick a payment method' }) }),
  tendered_minor: z.number().int().min(0).max(100_000_000).optional(),
  reference_number: optional_text(40),
});

interface PaymentRow {
  receipt_number: string;
  patient_id: number;
  total_minor: number;
  method: string;
  reference_number: string | null;
  tendered_minor: number;
  change_minor: number;
  paid_at: string;
  cashier_name: string | null;
}

export function receipt_view(patient_id: number) {
  const row = db
    .prepare(
      `SELECT p.receipt_number, p.patient_id, p.total_minor, p.method, p.reference_number, p.tendered_minor, p.change_minor, p.paid_at, u.full_name AS cashier_name
       FROM payments p LEFT JOIN users u ON u.id = p.cashier_id WHERE p.patient_id = ?`,
    )
    .get(patient_id) as PaymentRow | undefined;
  if (!row) throw not_found('This patient has no receipt yet.');
  return {
    receipt_number: row.receipt_number,
    paid_at: row.paid_at,
    method: row.method,
    reference_number: row.reference_number,
    total_minor: row.total_minor,
    tendered_minor: row.tendered_minor,
    change_minor: row.change_minor,
    cashier_name: row.cashier_name,
    patient: patient_view(get_patient_row(row.patient_id)),
  };
}

function pay(input: z.infer<typeof payment_schema>, user: AuthUser) {
  const patient = get_patient_row(input.patient_id);
  const today = local_today().date;
  if (patient.ticket_date !== today) throw conflict('This ticket is from another day. Register the patient again.');
  if (patient.status !== 'unpaid') throw conflict('This patient has already paid or was cancelled.');
  const consults = db.prepare("SELECT id, doctor_id, fee_minor FROM consults WHERE patient_id = ? AND status = 'unpaid' ORDER BY id").all(patient.id) as {
    id: number;
    doctor_id: number;
    fee_minor: number;
  }[];
  const total = consults.reduce((sum, consult) => sum + consult.fee_minor, 0);
  let tendered = total;
  if (input.method === 'cash') {
    tendered = input.tendered_minor ?? total;
    if (tendered < total) throw validation_error('The cash given is less than the total.', { tendered_minor: 'Give at least the total' });
  } else if (!input.reference_number || input.reference_number.length < 4) {
    throw validation_error('Type the reference number.', { reference_number: 'Type at least 4 characters' });
  }
  db.transaction(() => {
    const seq = next_counter(`receipt:${today}`);
    db.prepare(
      `INSERT INTO payments (receipt_number, patient_id, cashier_id, total_minor, method, reference_number, tendered_minor, change_minor)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(`OR-${today.replace(/-/g, '')}-${pad(seq, 4)}`, patient.id, user.id, total, input.method, input.reference_number ?? null, tendered, tendered - total);
    db.prepare("UPDATE patients SET status = 'on_process', paid_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(patient.id);
    for (const consult of consults) {
      db.prepare("UPDATE consults SET status = 'waiting', queued_seq = ?, queued_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(next_counter('queue_seq'), consult.id);
      write_log('ENQUEUE', `ENQUEUE ${patient.patient_number} ${patient.full_name} at the rear of ${doctor_code(consult.doctor_id)}`, {
        user_id: user.id,
        doctor_id: consult.doctor_id,
        patient_id: patient.id,
        consult_id: consult.id,
      });
    }
  })();
  return receipt_view(patient.id);
}

export async function payments_routes(app: FastifyInstance): Promise<void> {
  app.post('/payments', async (request, reply) => {
    const user = require_role(request, 'admin', 'cashier');
    reply.status(201);
    return { receipt: pay(parse_input(payment_schema, request.body), user) };
  });

  app.get('/payments/:id/receipt', async (request) => {
    require_role(request, 'admin', 'cashier', 'desk');
    return { receipt: receipt_view(parse_id(request.params)) };
  });
}

export { pay };
export type PaymentInput = z.infer<typeof payment_schema>;
