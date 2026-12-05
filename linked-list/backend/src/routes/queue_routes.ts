import { send_json } from '../http_utils.js';
import { get_queue, insert_song, remove_song, search_song, traverse, verify_queue } from '../linked_list.js';
import { first_queue, insert_queue } from '../queries.js';
import type { Router } from '../router.js';
import { check_placement, check_song_input, req_text } from '../validate.js';

function current_queue_id(): number {
  return (first_queue() ?? insert_queue('Karaoke Night')).id;
}

function queue_payload(queue_id: number) {
  const queue = get_queue(queue_id);
  const songs = traverse(queue).map((song, position) => ({ ...song, position }));
  return { queue, songs, integrity: verify_queue(queue_id) };
}

export function register_queue_routes(router: Router): void {
  router.add('GET', '/api/queue', async ({ res }) => {
    send_json(res, 200, queue_payload(current_queue_id()));
  });

  router.add('POST', '/api/queue/songs', async ({ res, body }) => {
    const queue_id = current_queue_id();
    const input = check_song_input(body);
    const placement = check_placement(body.placement);
    const { song, trace } = insert_song(queue_id, input, placement);
    send_json(res, 201, { ...queue_payload(queue_id), trace, focus_id: song?.id ?? null });
  });

  router.add('POST', '/api/queue/finish', async ({ res }) => {
    const queue_id = current_queue_id();
    const queue = get_queue(queue_id);
    const trace = queue.head_id === null ? ['the queue is empty'] : remove_song(queue.head_id).trace;
    send_json(res, 200, { ...queue_payload(queue_id), trace, focus_id: null });
  });

  router.add('POST', '/api/queue/search', async ({ res, body }) => {
    const queue_id = current_queue_id();
    const found = search_song(queue_id, req_text(body, 'title', 80));
    send_json(res, 200, { ...queue_payload(queue_id), trace: found.trace, focus_id: found.song?.id ?? null, found: found.song !== null });
  });

  router.add('POST', '/api/queue/cancel', async ({ res, body }) => {
    const queue_id = current_queue_id();
    const found = search_song(queue_id, req_text(body, 'title', 80));
    const trace = found.song ? [...found.trace, ...remove_song(found.song.id).trace] : found.trace;
    send_json(res, 200, { ...queue_payload(queue_id), trace, focus_id: null, found: found.song !== null });
  });
}
