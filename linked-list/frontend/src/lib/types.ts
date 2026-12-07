export type Genre = 'opm' | 'pop' | 'rock' | 'ballad' | 'rnb' | 'classic';

export type Role = 'admin' | 'user';

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  active: boolean;
  last_login_at: string | null;
  avatar_updated_at: string | null;
  created_at: string;
}

export interface ActivityItem {
  id: number;
  user_name: string;
  action: string;
  detail: string;
  created_at: string;
}

export interface AdminOverview {
  queue_title: string;
  song_count: number;
  now_playing: string | null;
  integrity: Integrity;
  user_count: number;
  admin_count: number;
  disabled_count: number;
  pending_requests: number;
}

export interface ActivityPage {
  items: ActivityItem[];
  total: number;
  page: number;
  pages: number;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface SongRequest {
  id: number;
  user_id: number;
  user_name: string;
  title: string;
  artist: string;
  genre: Genre;
  singer: string;
  status: RequestStatus;
  note: string;
  created_at: string;
  resolved_at: string | null;
}

export interface ProfileStats {
  logins: number;
  actions: number;
  requests: Record<RequestStatus, number>;
}

export interface ProfilePayload {
  user: User;
  stats: ProfileStats;
  activity: ActivityItem[];
}

export interface UserPatch {
  name?: string;
  email?: string;
  role?: Role;
  active?: boolean;
}

export interface Queue {
  id: number;
  title: string;
  head_id: number | null;
  length: number;
  created_at: string;
  updated_at: string;
}

export interface Song {
  id: number;
  queue_id: number;
  next_id: number | null;
  position: number;
  title: string;
  artist: string;
  genre: Genre;
  singer: string;
  created_at: string;
  updated_at: string;
}

export interface Integrity {
  ok: boolean;
  problems: string[];
}

export interface QueuePayload {
  queue: Queue;
  songs: Song[];
  integrity: Integrity;
}

export interface MutationPayload extends QueuePayload {
  trace: string[];
  focus_id: number | null;
  found?: boolean;
}

export type Placement = { kind: 'tail' } | { kind: 'after'; song_id: number };

export interface SongInput {
  title: string;
  artist: string;
  genre: Genre;
  singer: string;
}
