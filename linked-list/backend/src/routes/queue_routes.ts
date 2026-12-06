import { send_json } from '../http_utils.js';
import { get_queue, insert_song, remove_song, search_song, traverse, verify_queue } from '../linked_list.js';
import { first_queue, insert_activity, insert_queue } from '../queries.js';
import type { Router } from '../router.js';
import type { PublicUser } from '../types.js';
import { check_placement, check_song_input, req_text } from '../validate.js';

const admin = { role: 'admin' } as const;

export function current_queue_id(): number {
  return (first_queue() ?? insert_queue('Karaoke Night')).id;
}

export function queue_payload(queue_id: number) {
  const queue = get_queue(queue_id);
  const songs = traverse(queue).map((song, position) => ({ ...song, position }));
  return { queue, songs, integrity: verify_queue(queue_id) };
}

function log(user: PublicUser | null, action: string, detail: string): void {
  if (user) insert_activity(user.id, user.name, action, detail);
}

export function register_queue_routes(router: Router): void {
  router.add('GET', '/api/queue', async ({ res }) => {
    send_json(res, 200, queue_payload(current_queue_id()));
  });

  router.add(
    'POST',
    '/api/queue/songs',
    async ({ res, body, user }) => {
      const queue_id = current_queue_id();
      const input = check_song_input(body);
      const placement = check_placement(body.placement);
      const { song, trace } = insert_song(queue_id, input, placement);
      log(user, placement.kind === 'after' ? 'priority' : 'reserve', `${input.title} for ${input.singer}`);
      send_json(res, 201, { ...queue_payload(queue_id), trace, focus_id: song?.id ?? null });
    },
    admin,
  );

  router.add(
    'POST',
    '/api/queue/finish',
    async ({ res, user }) => {
      const queue_id = current_queue_id();
      const queue = get_queue(queue_id);
      const head = queue.head_id === null ? null : queue.head_id;
      const trace = head === null ? ['the queue is empty'] : remove_song(head).trace;
      if (head !== null) log(user, 'finish', 'finished or skipped the playing song');
      send_json(res, 200, { ...queue_payload(queue_id), trace, focus_id: null });
    },
    admin,
  );

  router.add(
    'POST',
    '/api/queue/search',
    async ({ res, body }) => {
      const queue_id = current_queue_id();
      const found = search_song(queue_id, req_text(body, 'title', 80));
      send_json(res, 200, { ...queue_payload(queue_id), trace: found.trace, focus_id: found.song?.id ?? null, found: found.song !== null });
    },
    admin,
  );

  router.add(
    'POST',
    '/api/queue/cancel',
    async ({ res, body, user }) => {
      const queue_id = current_queue_id();
      const title = req_text(body, 'title', 80);
      const found = search_song(queue_id, title);
      const trace = found.song ? [...found.trace, ...remove_song(found.song.id).trace] : found.trace;
      if (found.song) log(user, 'cancel', found.song.title);
      send_json(res, 200, { ...queue_payload(queue_id), trace, focus_id: null, found: found.song !== null });
    },
    admin,
  );
}
