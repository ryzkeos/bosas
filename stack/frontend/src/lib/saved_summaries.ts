export type Picks = Record<string, number>;

export interface SavedSummary {
  id: string;
  saved_at: string;
  picks: Picks;
}

const picks_key = 'gala_plan_picks';
const saved_key = 'gala_plan_saved';
const max_saved = 20;
const id_pattern = /^[a-f0-9-]{36}$/;

function is_picks(value: unknown): value is Picks {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  return Object.entries(value).every(([id, qty]) => id_pattern.test(id) && Number.isInteger(qty) && (qty as number) >= 1 && (qty as number) <= 999);
}

function read(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function load_picks(): Picks {
  const value = read(picks_key);
  return is_picks(value) ? value : {};
}

export const store_picks = (picks: Picks): void => write(picks_key, picks);

export function load_saved(): SavedSummary[] {
  const value = read(saved_key);
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is SavedSummary => typeof entry?.id === 'string' && typeof entry?.saved_at === 'string' && is_picks(entry?.picks));
}

export function store_saved(list: SavedSummary[]): SavedSummary[] {
  const trimmed = list.slice(0, max_saved);
  write(saved_key, trimmed);
  return trimmed;
}
