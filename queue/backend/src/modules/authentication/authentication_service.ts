import type { FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import { db } from '../../infrastructure/database/database_connection.js';
import { ENV, SESSION_COOKIE_NAME } from '../../config/environment.js';
import { create_session_token, hash_password, hash_session_token, verify_password } from '../../shared/utils/password_utils.js';
import { conflict, unauthorized, validation_error } from '../../core/errors/app_error.js';
import type { AuthUser } from '../../core/middleware/authentication_middleware.js';
import type { UserRole } from '../../shared/constants/domain_constants.js';
import type { account_schema, login_schema, password_change_schema } from './authentication_schema.js';

interface UserRow {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: UserRole;
  doctor_id: number | null;
  is_active: number;
}

function to_auth_user(row: UserRow): AuthUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    doctor_id: row.doctor_id,
  };
}

export function start_session(request: FastifyRequest, reply: FastifyReply, user_id: number): void {
  const token = create_session_token();
  const max_age = ENV.SESSION_DAYS * 24 * 60 * 60;
  const expires_at = new Date(Date.now() + max_age * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hash_session_token(token), user_id, expires_at);
  reply.setCookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: request.protocol === 'https',
    path: '/',
    maxAge: max_age,
  });
}

export function end_session(request: FastifyRequest, reply: FastifyReply): void {
  const token = request.cookies[SESSION_COOKIE_NAME];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash_session_token(token));
  reply.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
}

export async function login(input: z.infer<typeof login_schema>): Promise<AuthUser> {
  const row = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(input.username, input.username) as UserRow | undefined;
  const valid = row ? await verify_password(input.password, row.password_hash) : false;
  if (!row || !valid) throw unauthorized('Username or password is wrong.');
  if (!row.is_active) throw unauthorized('This account is turned off. Ask the admin.');
  return to_auth_user(row);
}

export function get_me(user: AuthUser) {
  const doctor = user.doctor_id
    ? (db.prepare('SELECT id, full_name FROM doctors WHERE id = ?').get(user.doctor_id) as { id: number; full_name: string } | undefined)
    : undefined;
  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      doctor: doctor ? { id: doctor.id, code: `DR${doctor.id}`, full_name: doctor.full_name } : null,
    },
  };
}

export function assert_account_free(username: string, email: string, own_id = 0): void {
  if (db.prepare('SELECT 1 FROM users WHERE username = ? AND id != ?').get(username, own_id)) {
    throw conflict('This username is taken.', { username: 'This username is taken' });
  }
  if (db.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').get(email, own_id)) {
    throw conflict('This email is already used.', { email: 'This email is already used' });
  }
}

export function insert_user(input: {
  username: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: UserRole;
  doctor_id?: number | null;
}): number {
  const result = db
    .prepare('INSERT INTO users (username, email, password_hash, full_name, role, doctor_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(input.username, input.email, input.password_hash, input.full_name, input.role, input.doctor_id ?? null);
  return Number(result.lastInsertRowid);
}

export function update_account(user: AuthUser, input: z.infer<typeof account_schema>): AuthUser {
  assert_account_free(input.username, input.email, user.id);
  db.prepare('UPDATE users SET username = ?, email = ?, full_name = ? WHERE id = ?').run(input.username, input.email, input.full_name, user.id);
  return { ...user, username: input.username, email: input.email, full_name: input.full_name };
}

export async function change_password(user: AuthUser, current_token: string | undefined, input: z.infer<typeof password_change_schema>): Promise<void> {
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id) as { password_hash: string } | undefined;
  const valid = row ? await verify_password(input.current_password, row.password_hash) : false;
  if (!valid) throw validation_error('The current password is wrong.', { current_password: 'The current password is wrong' });
  const password_hash = await hash_password(input.new_password);
  db.transaction(() => {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(password_hash, user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(user.id, current_token ? hash_session_token(current_token) : '');
  })();
}

export async function ensure_admin(): Promise<boolean> {
  if (db.prepare("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1").get()) return false;
  const password_hash = await hash_password(ENV.ADMIN_PASSWORD);
  insert_user({ username: 'admin', email: ENV.ADMIN_EMAIL, password_hash, full_name: ENV.ADMIN_NAME, role: 'admin' });
  return true;
}

export function admin_user(): AuthUser {
  const row = db.prepare("SELECT * FROM users WHERE role = 'admin' ORDER BY id LIMIT 1").get() as UserRow;
  return to_auth_user(row);
}
