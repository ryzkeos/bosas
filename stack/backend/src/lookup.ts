import { HttpError } from './http_utils.js';
import { get_category, get_inclusion, get_theme } from './queries.js';
import type { Category, Inclusion, Theme } from './types.js';

export function get_category_or_404(id: string): Category {
  const category = get_category(id);
  if (!category) throw new HttpError(404, 'category not found');
  return category;
}

export function get_theme_or_404(id: string): Theme {
  const theme = get_theme(id);
  if (!theme) throw new HttpError(404, 'theme not found');
  return theme;
}

export function get_inclusion_or_404(id: string): Inclusion {
  const inclusion = get_inclusion(id);
  if (!inclusion) throw new HttpError(404, 'inclusion not found');
  return inclusion;
}
