import { config } from './config.js';
import { HttpError, type Body } from './http_utils.js';
import { hash_password, verify_password } from './passwords.js';
import { find_user_by_email, insert_user } from './queries.js';
import type { PublicUser, Role, User } from './types.js';
import { check_password, req_text } from './validate.js';

let dummy_hash: Promise<string> | null = null;

export function to_public_user(user: User): PublicUser {
  const { password_hash, active, avatar, avatar_type, ...rest } = user;
  return { ...rest, active: active === 1 };
}

export function normalize_email(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, 'email is required');
  return value.trim().toLowerCase();
}

export function check_email(value: unknown): string {
  const email = normalize_email(value);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) throw new HttpError(400, 'enter a valid email');
  return email;
}

export async function create_account(body: Body, role: Role): Promise<User> {
  const email = check_email(body.email);
  const name = req_text(body, 'name', 60);
  const password = check_password(body.password, 'password');
  if (find_user_by_email(email)) throw new HttpError(409, 'that email is already in use');
  return insert_user(email, name, await hash_password(password), role);
}

export async function check_credentials(email: string, password: string): Promise<User | null> {
  const user = find_user_by_email(email);
  if (!user) {
    dummy_hash ??= hash_password('not_a_real_password');
    await verify_password(password, await dummy_hash);
    return null;
  }
  return (await verify_password(password, user.password_hash)) ? user : null;
}

export async function ensure_admin(): Promise<boolean> {
  if (find_user_by_email(config.admin_email)) return false;
  insert_user(config.admin_email, config.admin_name, await hash_password(config.admin_password), 'admin');
  return true;
}
