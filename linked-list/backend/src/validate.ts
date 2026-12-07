import { HttpError, type Body } from './http_utils.js';
import { genres, type CatalogInput, type Genre, type Placement, type SongInput } from './types.js';

export function req_text(body: Body, key: string, max: number): string {
  const value = body[key];
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, `${key} is required`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new HttpError(400, `${key} must be at most ${max} characters`);
  return trimmed;
}

export function opt_text(body: Body, key: string, max: number): string {
  const value = body[key];
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new HttpError(400, `${key} must be text`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new HttpError(400, `${key} must be at most ${max} characters`);
  return trimmed;
}

export function opt_int(body: Body, key: string, min: number, max: number): number | null {
  const value = body[key];
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new HttpError(400, `${key} must be a whole number between ${min} and ${max}`);
  }
  return value;
}

export function req_int(body: Body, key: string, min: number, max: number): number {
  const value = opt_int(body, key, min, max);
  if (value === null) throw new HttpError(400, `${key} is required`);
  return value;
}

export const min_password = 8;
export const max_password = 100;

export function check_password(value: unknown, label: string): string {
  const password = typeof value === 'string' ? value : '';
  if (password.length < min_password || password.length > max_password) throw new HttpError(400, `${label} must be ${min_password} to ${max_password} characters`);
  return password;
}

export function parse_id(value: string | undefined, label: string): number {
  const id = Number(value);
  if (!value || !Number.isSafeInteger(id) || id < 1) throw new HttpError(400, `invalid ${label} id`);
  return id;
}

function pick<T extends string>(value: unknown, options: readonly T[], key: string): T {
  if (typeof value !== 'string' || !options.includes(value as T)) {
    throw new HttpError(400, `${key} must be one of: ${options.join(', ')}`);
  }
  return value as T;
}

export function check_song_input(body: Body): SongInput {
  const genre: Genre = pick(body.genre, genres, 'genre');
  return {
    genre,
    title: req_text(body, 'title', 80),
    artist: req_text(body, 'artist', 60),
    singer: req_text(body, 'singer', 40),
  };
}

export function check_catalog_input(body: Body): CatalogInput {
  return {
    genre: pick(body.genre, genres, 'genre'),
    title: req_text(body, 'title', 80),
    artist: req_text(body, 'artist', 60),
  };
}

export function check_placement(value: unknown): Placement {
  if (value === undefined || value === null) return { kind: 'tail' };
  if (typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'placement must be an object');
  const placement = value as Body;
  const kind = pick(placement.kind, ['tail', 'after'] as const, 'placement.kind');
  if (kind === 'after') return { kind, song_id: req_int(placement, 'song_id', 1, Number.MAX_SAFE_INTEGER) };
  return { kind };
}
