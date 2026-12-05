import { HttpError, send_json } from '../http_utils.js';
import { get_category_or_404, get_inclusion_or_404, get_theme_or_404 } from '../lookup.js';
import {
  list_all_themes,
  list_board_inclusions,
  list_categories,
  list_inclusions_by_ids,
  list_inclusions_of_theme,
  list_themes_in_category,
} from '../queries.js';
import type { Router } from '../router.js';

export function register_public_routes(router: Router): void {
  router.add('GET', '/api/health', async ({ res }) => {
    send_json(res, 200, { status: 'ok' });
  });

  router.add('GET', '/api/categories', async ({ res }) => {
    send_json(res, 200, list_categories());
  });

  router.add('GET', '/api/board', async ({ res }) => {
    send_json(res, 200, { categories: list_categories(), themes: list_all_themes(), inclusions: list_board_inclusions() });
  });

  router.add('GET', '/api/summary', async ({ req, res }) => {
    const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
    const ids = [...new Set((params.get('ids') ?? '').split(',').map((id) => id.trim()).filter(Boolean))];
    if (ids.length > 100) throw new HttpError(400, 'pick at most 100 inclusions');
    if (ids.some((id) => !/^[a-f0-9-]{36}$/.test(id))) throw new HttpError(400, 'ids must be inclusion ids');
    send_json(res, 200, list_inclusions_by_ids(ids));
  });

  router.add('GET', '/api/categories/:id', async ({ res, params }) => {
    const category = get_category_or_404(params.id!);
    send_json(res, 200, { category, themes: list_themes_in_category(category.id) });
  });

  router.add('GET', '/api/themes/:id', async ({ res, params }) => {
    const theme = get_theme_or_404(params.id!);
    const category = get_category_or_404(theme.category_id);
    send_json(res, 200, { theme, category, themes: list_themes_in_category(category.id), inclusions: list_inclusions_of_theme(theme.id) });
  });

  router.add('GET', '/api/inclusions/:id', async ({ res, params }) => {
    const inclusion = get_inclusion_or_404(params.id!);
    const theme = get_theme_or_404(inclusion.theme_id);
    const category = get_category_or_404(theme.category_id);
    send_json(res, 200, {
      inclusion,
      theme,
      category,
      themes: list_themes_in_category(category.id),
      siblings: list_inclusions_of_theme(theme.id).filter((other) => other.id !== inclusion.id),
    });
  });
}
