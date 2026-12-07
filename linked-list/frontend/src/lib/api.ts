import type { ActivityPage, AdminOverview, Genre, MutationPayload, Placement, ProfilePayload, QueuePayload, RequestStatus, Role, SongInput, SongRequest, User, UserPatch } from './types';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Could Not Reach The Server. Check Your Connection And Try Again.');
  }
  if (response.status === 204) return undefined as T;
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = (data as { error?: unknown } | null)?.error;
    if (response.status >= 500) throw new ApiError(response.status, 'Something Went Wrong On The Server. Please Try Again.');
    throw new ApiError(response.status, typeof message === 'string' ? sentence(message) : 'The Request Failed. Please Try Again.');
  }
  return data as T;
}

function sentence(message: string): string {
  const trimmed = message.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : 'The Request Failed. Please Try Again.';
}

export const api = {
  me: () => request<{ user: User | null }>('GET', '/api/auth/me'),
  login: (email: string, password: string) => request<{ user: User }>('POST', '/api/auth/login', { email, password }),
  signup: (name: string, email: string, password: string) => request<{ user: User }>('POST', '/api/auth/signup', { name, email, password }),
  catalog: () => request<{ songs: { id: number; title: string; artist: string; genre: Genre }[] }>('GET', '/api/catalog'),
  logout: () => request<void>('POST', '/api/auth/logout'),
  queue: () => request<QueuePayload>('GET', '/api/queue'),
  reserve: (input: SongInput, placement: Placement) => request<MutationPayload>('POST', '/api/queue/songs', { ...input, placement }),
  finish: () => request<MutationPayload>('POST', '/api/queue/finish', {}),
  search: (title: string) => request<MutationPayload>('POST', '/api/queue/search', { title }),
  cancel: (title: string) => request<MutationPayload>('POST', '/api/queue/cancel', { title }),
  admin_overview: () => request<AdminOverview>('GET', '/api/admin/overview'),
  admin_users: () => request<{ users: User[] }>('GET', '/api/admin/users'),
  create_user: (input: { name: string; email: string; password: string; role: Role }) => request<{ user: User }>('POST', '/api/admin/users', input),
  update_user: (id: number, patch: UserPatch) => request<{ user: User }>('PATCH', `/api/admin/users/${id}`, patch),
  reset_password: (id: number, password: string) => request<void>('POST', `/api/admin/users/${id}/password`, { password }),
  admin_activity: (filter: { page: number; action: string; q: string }) => {
    const query = new URLSearchParams({ page: String(filter.page) });
    if (filter.action) query.set('action', filter.action);
    if (filter.q) query.set('q', filter.q);
    return request<ActivityPage>('GET', `/api/admin/activity?${query.toString()}`);
  },
  admin_requests: (status?: RequestStatus) => request<{ requests: SongRequest[]; counts: Record<RequestStatus, number> }>('GET', `/api/admin/requests${status ? `?status=${status}` : ''}`),
  approve_request: (id: number, priority: boolean) => request<MutationPayload & { request: SongRequest }>('POST', `/api/admin/requests/${id}/approve`, { priority }),
  reject_request: (id: number, note: string) => request<{ request: SongRequest }>('POST', `/api/admin/requests/${id}/reject`, { note }),
  profile: () => request<ProfilePayload>('GET', '/api/profile'),
  update_profile: (input: { name: string; email: string }) => request<{ user: User }>('PATCH', '/api/profile', input),
  change_password: (current_password: string, new_password: string) => request<void>('POST', '/api/profile/password', { current_password, new_password }),
  upload_avatar: (image: string) => request<{ user: User }>('PUT', '/api/profile/avatar', { image }),
  remove_avatar: () => request<{ user: User }>('DELETE', '/api/profile/avatar'),
  my_requests: () => request<{ requests: SongRequest[] }>('GET', '/api/requests/mine'),
  request_song: (input: SongInput) => request<{ request: SongRequest }>('POST', '/api/requests', input),
  cancel_request: (id: number) => request<void>('DELETE', `/api/requests/${id}`),
  add_catalog_song: (input: { title: string; artist: string; genre: Genre }) => request<{ song: { id: number } }>('POST', '/api/admin/catalog', input),
  delete_catalog_song: (id: number) => request<void>('DELETE', `/api/admin/catalog/${id}`),
  delete_user: (id: number) => request<void>('DELETE', `/api/admin/users/${id}`),
  rename_queue: (title: string) => request<QueuePayload>('POST', '/api/admin/queue/rename', { title }),
  clear_queue: () => request<QueuePayload>('POST', '/api/admin/queue/clear', {}),
};

export function avatar_url(user: Pick<User, 'id' | 'avatar_updated_at'>): string | undefined {
  return user.avatar_updated_at ? `/api/users/${user.id}/avatar?v=${encodeURIComponent(user.avatar_updated_at)}` : undefined;
}

export function error_message(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something Went Wrong. Please Try Again.';
}
