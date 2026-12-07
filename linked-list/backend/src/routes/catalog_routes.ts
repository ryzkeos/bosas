import { HttpError, send_empty, send_json } from '../http_utils.js';
import { delete_catalog_row, find_catalog_duplicate, find_catalog_song, insert_activity, insert_catalog_song, list_catalog } from '../queries.js';
import type { Router } from '../router.js';
import { check_catalog_input, parse_id } from '../validate.js';

export function register_catalog_routes(router: Router): void {
  router.add('GET', '/api/catalog', async ({ res }) => {
    send_json(res, 200, { songs: list_catalog() });
  });

  router.add(
    'POST',
    '/api/admin/catalog',
    async ({ res, body, user }) => {
      const input = check_catalog_input(body);
      if (find_catalog_duplicate(input.title, input.artist)) throw new HttpError(409, 'that song is already in the catalog');
      const song = insert_catalog_song(input);
      insert_activity(user!.id, user!.name, 'add_catalog_song', `${song.title} by ${song.artist}`);
      send_json(res, 201, { song });
    },
    { role: 'admin' },
  );

  router.add(
    'DELETE',
    '/api/admin/catalog/:id',
    async ({ res, params, user }) => {
      const target = find_catalog_song(parse_id(params.id, 'song'));
      if (!target) throw new HttpError(404, 'song not found');
      delete_catalog_row(target.id);
      insert_activity(user!.id, user!.name, 'remove_catalog_song', `${target.title} by ${target.artist}`);
      send_empty(res);
    },
    { role: 'admin', body: false },
  );
}
