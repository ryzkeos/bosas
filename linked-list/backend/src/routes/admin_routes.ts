import { HttpError, send_empty, send_json } from '../http_utils.js';
import { insert_song, get_queue } from '../linked_list.js';
import { hash_password } from '../passwords.js';
import {
  clear_queue_songs,
  count_activity,
  count_admins,
  count_requests_by_status,
  delete_user_row,
  find_request,
  find_user_by_email,
  find_user_by_id,
  insert_activity,
  insert_user,
  list_activity,
  list_requests,
  list_users,
  resolve_request,
  set_queue_title,
  set_user_password,
  set_user_role,
  update_user_fields,
} from '../queries.js';
import type { Router } from '../router.js';
import { activity_actions, request_statuses, roles, type ActivityAction, type Placement, type RequestStatus, type Role, type User } from '../types.js';
import { check_email, to_public_user } from '../users.js';
import { check_password, opt_text, parse_id, req_text } from '../validate.js';
import { current_queue_id, queue_payload } from './queue_routes.js';

const admin = { role: 'admin' } as const;
const activity_page_size = 15;

function read_role(value: unknown): Role {
  if (typeof value !== 'string' || !roles.includes(value as Role)) throw new HttpError(400, `role must be one of: ${roles.join(', ')}`);
  return value as Role;
}

function read_flag(value: unknown, key: string): boolean {
  if (typeof value !== 'boolean') throw new HttpError(400, `${key} must be true or false`);
  return value;
}

function is_last_admin(target: User): boolean {
  return target.role === 'admin' && target.active === 1 && count_admins() <= 1;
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
    disabled_count: users.filter((item) => item.active !== 1).length,
    pending_requests: count_requests_by_status().pending,
  };
}

function read_query(url: string | undefined): URLSearchParams {
  return new URL(url ?? '/', 'http://localhost').searchParams;
}

export function register_admin_routes(router: Router): void {
  router.add('GET', '/api/admin/overview', async ({ res }) => send_json(res, 200, overview()), admin);

  router.add(
    'GET',
    '/api/admin/activity',
    async ({ req, res }) => {
      const query = read_query(req.url);
      const action = query.get('action') ?? '';
      if (action && !activity_actions.includes(action as ActivityAction)) throw new HttpError(400, 'unknown action filter');
      const search = (query.get('q') ?? '').trim().slice(0, 60);
      const filter = { action: (action || undefined) as ActivityAction | undefined, search: search || undefined };
      const total = count_activity(filter);
      const pages = Math.max(1, Math.ceil(total / activity_page_size));
      const requested = Number(query.get('page') ?? 1);
      const page = Number.isInteger(requested) && requested >= 1 ? Math.min(requested, pages) : 1;
      send_json(res, 200, { items: list_activity(filter, activity_page_size, (page - 1) * activity_page_size), total, page, pages });
    },
    admin,
  );

  router.add('GET', '/api/admin/users', async ({ res }) => send_json(res, 200, { users: list_users().map(to_public_user) }), admin);

  router.add(
    'POST',
    '/api/admin/users',
    async ({ res, body, user }) => {
      const email = check_email(body.email);
      const name = req_text(body, 'name', 60);
      const role = read_role(body.role);
      const password = check_password(body.password, 'password');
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
      if (['role', 'name', 'email', 'active'].every((key) => body[key] === undefined)) throw new HttpError(400, 'nothing to update');
      const role = body.role === undefined ? target.role : read_role(body.role);
      const active = body.active === undefined ? target.active === 1 : read_flag(body.active, 'active');
      const name = body.name === undefined ? target.name : req_text(body, 'name', 60);
      const email = body.email === undefined ? target.email : check_email(body.email);
      if (email !== target.email) {
        const other = find_user_by_email(email);
        if (other && other.id !== target.id) throw new HttpError(409, 'that email is already in use');
      }
      if (target.id === user!.id && role !== 'admin') throw new HttpError(409, 'you cannot remove your own admin role');
      if (target.id === user!.id && !active) throw new HttpError(409, 'you cannot disable your own account');
      if ((role !== 'admin' || !active) && is_last_admin(target)) throw new HttpError(409, 'at least one active admin must remain');
      const changes: string[] = [];
      if (name !== target.name) changes.push('renamed');
      if (email !== target.email) changes.push(`email changed from ${target.email}`);
      if (active !== (target.active === 1)) changes.push(active ? 'enabled' : 'disabled');
      update_user_fields(id, { name, email, active });
      if (role !== target.role) {
        set_user_role(id, role);
        insert_activity(user!.id, user!.name, 'change_role', `${email} to ${role}`);
      }
      if (changes.length > 0) insert_activity(user!.id, user!.name, 'update_user', `${email}: ${changes.join(', ')}`);
      send_json(res, 200, { user: to_public_user(find_user_by_id(id)!) });
    },
    admin,
  );

  router.add(
    'POST',
    '/api/admin/users/:id/password',
    async ({ res, params, body, user }) => {
      const target = find_user_by_id(parse_id(params.id, 'user'));
      if (!target) throw new HttpError(404, 'user not found');
      set_user_password(target.id, await hash_password(check_password(body.password, 'password')));
      insert_activity(user!.id, user!.name, 'reset_password', target.email);
      send_empty(res);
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
      if (is_last_admin(target)) throw new HttpError(409, 'at least one active admin must remain');
      delete_user_row(id);
      insert_activity(user!.id, user!.name, 'delete_user', target.email);
      send_empty(res);
    },
    { ...admin, body: false },
  );

  router.add(
    'GET',
    '/api/admin/requests',
    async ({ req, res }) => {
      const status = read_query(req.url).get('status') ?? '';
      if (status && !request_statuses.includes(status as RequestStatus)) throw new HttpError(400, 'unknown status filter');
      send_json(res, 200, { requests: list_requests({ status: (status || undefined) as RequestStatus | undefined }), counts: count_requests_by_status() });
    },
    admin,
  );

  router.add(
    'POST',
    '/api/admin/requests/:id/approve',
    async ({ res, params, body, user }) => {
      const target = find_request(parse_id(params.id, 'request'));
      if (!target) throw new HttpError(404, 'request not found');
      if (target.status !== 'pending') throw new HttpError(409, 'this request was already handled');
      const queue_id = current_queue_id();
      const queue = get_queue(queue_id);
      const play_next = body.priority === true && queue.head_id !== null;
      const placement: Placement = play_next ? { kind: 'after', song_id: queue.head_id! } : { kind: 'tail' };
      const { song, trace } = insert_song(queue_id, { title: target.title, artist: target.artist, genre: target.genre, singer: target.singer }, placement);
      resolve_request(target.id, 'approved');
      insert_activity(user!.id, user!.name, 'approve_request', `${target.title} for ${target.user_name}`);
      send_json(res, 200, { request: find_request(target.id), ...queue_payload(queue_id), trace, focus_id: song?.id ?? null });
    },
    admin,
  );

  router.add(
    'POST',
    '/api/admin/requests/:id/reject',
    async ({ res, params, body, user }) => {
      const target = find_request(parse_id(params.id, 'request'));
      if (!target) throw new HttpError(404, 'request not found');
      if (target.status !== 'pending') throw new HttpError(409, 'this request was already handled');
      resolve_request(target.id, 'rejected', opt_text(body, 'note', 120));
      insert_activity(user!.id, user!.name, 'reject_request', `${target.title} for ${target.user_name}`);
      send_json(res, 200, { request: find_request(target.id) });
    },
    admin,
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
