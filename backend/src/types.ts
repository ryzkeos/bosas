export const genres = ['opm', 'pop', 'rock', 'ballad', 'rnb', 'classic'] as const;
export type Genre = (typeof genres)[number];

export interface User {
  id: number;
  email: string;
  name: string;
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
