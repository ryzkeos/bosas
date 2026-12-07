export const genres = ['opm', 'pop', 'rock', 'ballad', 'rnb', 'classic'] as const;
export type Genre = (typeof genres)[number];

export const roles = ['admin', 'user'] as const;
export type Role = (typeof roles)[number];

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  active: number;
  last_login_at: string | null;
  avatar: Uint8Array | null;
  avatar_type: string | null;
  avatar_updated_at: string | null;
  password_hash: string;
  created_at: string;
}

export type PublicUser = Omit<User, 'password_hash' | 'active' | 'avatar' | 'avatar_type'> & { active: boolean };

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

export interface CatalogInput {
  title: string;
  artist: string;
  genre: Genre;
}

export interface CatalogSong extends CatalogInput {
  id: number;
  created_at: string;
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

export const request_statuses = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type RequestStatus = (typeof request_statuses)[number];

export interface SongRequest extends SongInput {
  id: number;
  user_id: number;
  user_name: string;
  status: RequestStatus;
  note: string;
  created_at: string;
  resolved_at: string | null;
}

export const activity_actions = [
  'login',
  'reserve',
  'priority',
  'finish',
  'cancel',
  'rename_queue',
  'clear_queue',
  'create_user',
  'update_user',
  'change_role',
  'delete_user',
  'reset_password',
  'update_profile',
  'change_password',
  'request_song',
  'cancel_request',
  'approve_request',
  'reject_request',
  'add_catalog_song',
  'remove_catalog_song',
] as const;
export type ActivityAction = (typeof activity_actions)[number];

export interface ActivityFilter {
  action?: ActivityAction;
  search?: string;
  user_id?: number;
}
