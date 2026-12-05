import { randomUUID } from 'node:crypto';
import { HttpError, send_empty, send_json, type Body } from '../http_utils.js';
import { get_theme_or_404, get_category_or_404, get_inclusion_or_404 } from '../lookup.js';
import {
  delete_theme,
  delete_category,
  delete_inclusion,
  find_theme_by_name,
  find_category_by_name,
  find_inclusion_by_name,
  insert_theme,
  insert_category,
  insert_inclusion,
  update_theme,
  update_category,
  update_inclusion,
} from '../queries.js';
import type { Router } from '../router.js';
import type { Category, Inclusion, Theme } from '../types.js';
import { opt_image, opt_text, req_int, req_text } from '../validate.js';

const admin = { admin: true };

function parse_category_fields(body: Body): Omit<Category, 'id'> {
  return {
    name: req_text(body, 'name', 80),
    description: opt_text(body, 'description', 1000),
    image_url: opt_image(body, 'image_url'),
  };
}

function parse_theme_fields(body: Body): Omit<Theme, 'id'> {
  const category = get_category_or_404(req_text(body, 'category_id', 64));
  return {
    category_id: category.id,
    name: req_text(body, 'name', 120),
    description: opt_text(body, 'description', 4000),
    image_url: opt_image(body, 'image_url'),
  };
}

function parse_inclusion_fields(body: Body): Omit<Inclusion, 'id'> {
  const theme = get_theme_or_404(req_text(body, 'theme_id', 64));
  return {
    theme_id: theme.id,
    name: req_text(body, 'name', 160),
    unit: opt_text(body, 'unit', 20) || 'pc',
    price_php: req_int(body, 'price_php', 0, 10000000),
    description: opt_text(body, 'description', 4000),
    image_url: opt_image(body, 'image_url'),
  };
}

export function register_admin_routes(router: Router): void {
  router.add('POST', '/api/categories', async ({ res, body }) => {
    const fields = parse_category_fields(body);
    if (find_category_by_name(fields.name)) throw new HttpError(409, 'a category with that name already exists');
    const category: Category = { id: randomUUID(), ...fields };
    insert_category(category);
    send_json(res, 201, category);
  }, admin);

  router.add('PUT', '/api/categories/:id', async ({ res, params, body }) => {
    const category = get_category_or_404(params.id!);
    const fields = parse_category_fields(body);
    const existing = find_category_by_name(fields.name);
    if (existing && existing.id !== category.id) throw new HttpError(409, 'a category with that name already exists');
    update_category(category.id, fields);
    send_json(res, 200, { ...category, ...fields });
  }, admin);

  router.add('DELETE', '/api/categories/:id', async ({ res, params }) => {
    delete_category(get_category_or_404(params.id!).id);
    send_empty(res);
  }, admin);

  router.add('POST', '/api/themes', async ({ res, body }) => {
    const fields = parse_theme_fields(body);
    if (find_theme_by_name(fields.category_id, fields.name)) throw new HttpError(409, 'this category already has a theme with that name');
    const theme: Theme = { id: randomUUID(), ...fields };
    insert_theme(theme);
    send_json(res, 201, theme);
  }, admin);

  router.add('PUT', '/api/themes/:id', async ({ res, params, body }) => {
    const theme = get_theme_or_404(params.id!);
    const fields = parse_theme_fields(body);
    const existing = find_theme_by_name(fields.category_id, fields.name);
    if (existing && existing.id !== theme.id) throw new HttpError(409, 'this category already has a theme with that name');
    update_theme(theme.id, fields);
    send_json(res, 200, { ...theme, ...fields });
  }, admin);

  router.add('DELETE', '/api/themes/:id', async ({ res, params }) => {
    delete_theme(get_theme_or_404(params.id!).id);
    send_empty(res);
  }, admin);

  router.add('POST', '/api/inclusions', async ({ res, body }) => {
    const fields = parse_inclusion_fields(body);
    if (find_inclusion_by_name(fields.theme_id, fields.name)) throw new HttpError(409, 'this theme already has an inclusion with that name');
    const inclusion: Inclusion = { id: randomUUID(), ...fields };
    insert_inclusion(inclusion);
    send_json(res, 201, inclusion);
  }, admin);

  router.add('PUT', '/api/inclusions/:id', async ({ res, params, body }) => {
    const inclusion = get_inclusion_or_404(params.id!);
    const fields = parse_inclusion_fields(body);
    const existing = find_inclusion_by_name(fields.theme_id, fields.name);
    if (existing && existing.id !== inclusion.id) throw new HttpError(409, 'this theme already has an inclusion with that name');
    update_inclusion(inclusion.id, fields);
    send_json(res, 200, { ...inclusion, ...fields });
  }, admin);

  router.add('DELETE', '/api/inclusions/:id', async ({ res, params }) => {
    delete_inclusion(get_inclusion_or_404(params.id!).id);
    send_empty(res);
  }, admin);
}
