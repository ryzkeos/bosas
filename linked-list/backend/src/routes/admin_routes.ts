import { HttpError, send_empty, send_json } from '../http_utils.js';
import { hash_password } from '../passwords.js';
import {
  clear_queue_songs,
  count_admins,
  delete_user_row,
  find_user_by_email,
  find_user_by_id,
  insert_activity,
  insert_user,
  list_activity,
  list_users,
  set_queue_title,
  set_user_role,
} from '../queries.js';
import type { Router } from '../router.js';
import { roles, type Role } from '../types.js';
import { normalize_email, to_public_user } from '../users.js';
import { parse_id, req_text } from '../validate.js';
import { current_queue_id, queue_payload } from './queue_routes.js';

const admin = { role: 'admin' } as const;
const min_password = 8;
const max_password = 100;

function read_role(value: unknown): Role {
  if (typeof value !== 'string' || !roles.includes(value as Role)) throw new HttpError(400, `role must be one of: ${roles.join(', ')}`);
  return value as Role;
}

function overview() {
  const payload = queue_payload(current_queue_id());
  const users = list_users();
  return {
    queue_title: payload.queue.title,
    song_count: payload.songs.length,
    now_playing: payload.songs[0]?.title ?? null,
    integrity: payload.integrity,
    user_count: users.length,
    admin_count: users.filter((item) => item.role === 'admin').length,
    activity: list_activity(25),
  };
}

export function register_admin_routes(router: Router): void {
  router.add('GET', '/api/admin/overview', async ({ res }) => send_json(res, 200, overview()), admin);

  router.add('GET', '/api/admin/users', async ({ res }) => send_json(res, 200, { users: list_users().map(to_public_user) }), admin);

  router.add(
    'POST',
    '/api/admin/users',
    async ({ res, body, user }) => {
      const email = normalize_email(body.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) throw new HttpError(400, 'enter a valid email');
      const name = req_text(body, 'name', 60);
      const role = read_role(body.role);
      const password = typeof body.password === 'string' ? body.password : '';
      if (password.length < min_password || password.length > max_password) throw new HttpError(400, `password must be ${min_password} to ${max_password} characters`);
      if (find_user_by_email(email)) throw new HttpError(409, 'that email is already in use');
      const created = insert_user(email, name, await hash_password(password), role);
      insert_activity(user!.id, user!.name, 'create_user', `${created.email} as ${role}`);
      send_json(res, 201, { user: to_public_user(created) });
    },
    admin,
  );

  router.add(
    'PATCH',
    '/api/admin/users/:id',
    async ({ res, params, body, user }) => {
      const id = parse_id(params.id, 'user');
      const target = find_user_by_id(id);
      if (!target) throw new HttpError(404, 'user not found');
      const role = read_role(body.role);
      if (target.role === 'admin' && role !== 'admin' && count_admins() <= 1) throw new HttpError(409, 'at least one admin must remain');
      if (target.id === user!.id && role !== 'admin') throw new HttpError(409, 'you cannot remove your own admin role');
      set_user_role(id, role);
      insert_activity(user!.id, user!.name, 'change_role', `${target.email} to ${role}`);
      send_json(res, 200, { user: to_public_user(find_user_by_id(id)!) });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/admin/users/:id',
    async ({ res, params, user }) => {
      const id = parse_id(params.id, 'user');
      const target = find_user_by_id(id);
      if (!target) throw new HttpError(404, 'user not found');
      if (target.id === user!.id) throw new HttpError(409, 'you cannot delete your own account');
      if (target.role === 'admin' && count_admins() <= 1) throw new HttpError(409, 'at least one admin must remain');
      delete_user_row(id);
      insert_activity(user!.id, user!.name, 'delete_user', target.email);
      send_empty(res);
    },
    { ...admin, body: false },
  );

  router.add(
    'POST',
    '/api/admin/queue/rename',
    async ({ res, body, user }) => {
      const queue_id = current_queue_id();
      const title = req_text(body, 'title', 60);
      set_queue_title(queue_id, title);
      insert_activity(user!.id, user!.name, 'rename_queue', title);
      send_json(res, 200, queue_payload(queue_id));
    },
    admin,
  );

  router.add(
    'POST',
    '/api/admin/queue/clear',
    async ({ res, user }) => {
      const queue_id = current_queue_id();
      const removed = clear_queue_songs(queue_id);
      insert_activity(user!.id, user!.name, 'clear_queue', `${removed} songs removed`);
      send_json(res, 200, queue_payload(queue_id));
    },
    admin,
  );
}
