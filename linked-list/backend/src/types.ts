export const genres = ['opm', 'pop', 'rock', 'ballad', 'rnb', 'classic'] as const;
export type Genre = (typeof genres)[number];

export const roles = ['admin', 'user'] as const;
export type Role = (typeof roles)[number];

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  password_hash: string;
  created_at: string;
}

export type PublicUser = Omit<User, 'password_hash'>;

export interface Queue {
  id: number;
  title: string;
  head_id: number | null;
  length: number;
  created_at: string;
  updated_at: string;
}

export interface SongInput {
  title: string;
  artist: string;
  genre: Genre;
  singer: string;
}

export interface Song extends SongInput {
  id: number;
  queue_id: number;
  next_id: number | null;
  created_at: string;
  updated_at: string;
}

export type Placement = { kind: 'tail' } | { kind: 'after'; song_id: number };

export interface Integrity {
  ok: boolean;
  problems: string[];
}

export interface Activity {
  id: number;
  user_id: number | null;
  user_name: string;
  action: string;
  detail: string;
  created_at: string;
}
