import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '../../infrastructure/database/database_connection.js';
import { not_found } from '../../core/errors/app_error.js';
import { require_role } from '../../core/middleware/authentication_middleware.js';
import { STAFF_ROLES } from '../../shared/constants/domain_constants.js';
import { hash_password } from '../../shared/utils/password_utils.js';
import { parse_id, parse_input, required_text } from '../../shared/validators/common_schema.js';
import { assert_account_free, insert_user } from '../authentication/authentication_service.js';
import { email_rules, password_rules, username_rules } from '../authentication/authentication_schema.js';

const staff_create_schema = z.object({
  full_name: required_text('Full name', 80),
  username: username_rules,
  email: email_rules,
  password: password_rules,
  role: z.enum(STAFF_ROLES, { errorMap: () => ({ message: 'Pick desk or cashier' }) }),
});

const staff_update_schema = z
  .object({
    full_name: required_text('Full name', 80),
    is_active: z.boolean(),
    password: password_rules,
  })
  .partial();

interface StaffRow {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
  doctor_id: number | null;
  is_active: number;
}

function staff_view(row: StaffRow) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    doctor_code: row.doctor_id ? `DR${row.doctor_id}` : null,
    is_active: row.is_active === 1,
  };
}

export async function staff_routes(app: FastifyInstance): Promise<void> {
  app.get('/staff', async (request) => {
    require_role(request, 'admin');
    const rows = db.prepare("SELECT id, username, email, full_name, role, doctor_id, is_active FROM users WHERE role != 'admin' ORDER BY role, full_name").all() as StaffRow[];
    return { items: rows.map(staff_view) };
  });

  app.post('/staff', async (request, reply) => {
    require_role(request, 'admin');
    const input = parse_input(staff_create_schema, request.body);
    assert_account_free(input.username, input.email);
    const id = insert_user({ ...input, password_hash: await hash_password(input.password) });
    reply.status(201);
    return { staff: staff_view(db.prepare('SELECT id, username, email, full_name, role, doctor_id, is_active FROM users WHERE id = ?').get(id) as StaffRow) };
  });

  app.patch('/staff/:id', async (request) => {
    require_role(request, 'admin');
    const id = parse_id(request.params);
    const input = parse_input(staff_update_schema, request.body);
    const row = db.prepare("SELECT id FROM users WHERE id = ? AND role != 'admin'").get(id);
    if (!row) throw not_found('This account was not found.');
    if (input.full_name !== undefined) db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(input.full_name, id);
    if (input.is_active !== undefined) {
      db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(input.is_active ? 1 : 0, id);
      if (!input.is_active) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
    }
    if (input.password !== undefined) {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hash_password(input.password), id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
    }
    return { staff: staff_view(db.prepare('SELECT id, username, email, full_name, role, doctor_id, is_active FROM users WHERE id = ?').get(id) as StaffRow) };
  });
}
