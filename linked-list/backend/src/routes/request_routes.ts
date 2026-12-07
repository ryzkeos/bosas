import { HttpError, send_empty, send_json } from '../http_utils.js';
import { count_requests_by_status, find_request, insert_activity, insert_request, list_requests, resolve_request } from '../queries.js';
import type { Router } from '../router.js';
import { check_song_input, parse_id } from '../validate.js';

const max_pending = 5;

export function register_request_routes(router: Router): void {
  router.add('GET', '/api/requests/mine', async ({ res, user }) => {
    send_json(res, 200, { requests: list_requests({ user_id: user!.id }, 50) });
  });

  router.add('POST', '/api/requests', async ({ res, body, user }) => {
    const input = check_song_input(body);
    if (count_requests_by_status(user!.id).pending >= max_pending) throw new HttpError(409, `you can have at most ${max_pending} pending requests`);
    const duplicate = list_requests({ user_id: user!.id, status: 'pending' }).some((item) => item.title.toLowerCase() === input.title.toLowerCase());
    if (duplicate) throw new HttpError(409, 'you already requested that song');
    const created = insert_request(user!.id, input);
    insert_activity(user!.id, user!.name, 'request_song', input.title);
    send_json(res, 201, { request: created });
  });

  router.add(
    'DELETE',
    '/api/requests/:id',
    async ({ res, params, user }) => {
      const target = find_request(parse_id(params.id, 'request'));
      if (!target || target.user_id !== user!.id) throw new HttpError(404, 'request not found');
      if (target.status !== 'pending') throw new HttpError(409, 'only pending requests can be cancelled');
      resolve_request(target.id, 'cancelled');
      insert_activity(user!.id, user!.name, 'cancel_request', target.title);
      send_empty(res);
    },
    { body: false },
  );
}
