import { password_limiter } from '../auth.js';
import { HttpError, send_empty, send_json } from '../http_utils.js';
import { hash_password, verify_password } from '../passwords.js';
import { decode_avatar, max_avatar_request_bytes } from '../avatar_utils.js';
import { count_activity, count_requests_by_status, find_user_by_email, find_user_by_id, insert_activity, list_activity, set_user_avatar, set_user_password, update_user_fields } from '../queries.js';
import type { Router } from '../router.js';
import { check_email, to_public_user } from '../users.js';
import { check_password, parse_id, req_text } from '../validate.js';

function profile_stats(user_id: number) {
  const logins = count_activity({ user_id, action: 'login' });
  return { logins, actions: count_activity({ user_id }) - logins, requests: count_requests_by_status(user_id) };
}

export function register_profile_routes(router: Router): void {
  router.add('GET', '/api/profile', async ({ res, user }) => {
    send_json(res, 200, { user, stats: profile_stats(user!.id), activity: list_activity({ user_id: user!.id }, 8) });
  });

  router.add('PATCH', '/api/profile', async ({ res, body, user }) => {
    const name = req_text(body, 'name', 60);
    const email = check_email(body.email);
    const other = find_user_by_email(email);
    if (other && other.id !== user!.id) throw new HttpError(409, 'that email is already in use');
    update_user_fields(user!.id, { name, email });
    insert_activity(user!.id, name, 'update_profile', '');
    send_json(res, 200, { user: to_public_user(find_user_by_id(user!.id)!) });
  });

  router.add(
    'PUT',
    '/api/profile/avatar',
    async ({ res, body, user }) => {
      const { image, type } = decode_avatar(body.image);
      set_user_avatar(user!.id, image, type);
      insert_activity(user!.id, user!.name, 'update_profile', 'profile photo changed');
      send_json(res, 200, { user: to_public_user(find_user_by_id(user!.id)!) });
    },
    { max_body: max_avatar_request_bytes },
  );

  router.add(
    'DELETE',
    '/api/profile/avatar',
    async ({ res, user }) => {
      set_user_avatar(user!.id, null, null);
      insert_activity(user!.id, user!.name, 'update_profile', 'profile photo removed');
      send_json(res, 200, { user: to_public_user(find_user_by_id(user!.id)!) });
    },
    { body: false },
  );

  router.add('GET', '/api/users/:id/avatar', async ({ res, params }) => {
    const target = find_user_by_id(parse_id(params.id, 'user'));
    if (!target?.avatar || !target.avatar_type) throw new HttpError(404, 'no photo');
    const bytes = Buffer.from(target.avatar);
    res.writeHead(200, { 'Content-Type': target.avatar_type, 'Content-Length': bytes.length, 'Cache-Control': 'private, max-age=86400' });
    res.end(bytes);
  });

  router.add('POST', '/api/profile/password', async ({ res, body, user }) => {
    const key = `password:${user!.id}`;
    if (!password_limiter.is_allowed(key)) throw new HttpError(429, 'too many attempts. try again later.');
    const current = typeof body.current_password === 'string' ? body.current_password : '';
    const next = check_password(body.new_password, 'new password');
    const row = find_user_by_id(user!.id)!;
    if (!current || !(await verify_password(current, row.password_hash))) {
      password_limiter.record(key);
      throw new HttpError(403, 'current password is incorrect');
    }
    if (next === current) throw new HttpError(400, 'choose a password different from the current one');
    set_user_password(row.id, await hash_password(next));
    password_limiter.clear(key);
    insert_activity(row.id, row.name, 'change_password', '');
    send_empty(res);
  });
}
