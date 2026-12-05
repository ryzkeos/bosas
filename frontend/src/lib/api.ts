import type { MutationPayload, Placement, QueuePayload, SongInput, User } from './types';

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
  logout: () => request<void>('POST', '/api/auth/logout'),
  queue: () => request<QueuePayload>('GET', '/api/queue'),
  reserve: (input: SongInput, placement: Placement) => request<MutationPayload>('POST', '/api/queue/songs', { ...input, placement }),
  finish: () => request<MutationPayload>('POST', '/api/queue/finish', {}),
  search: (title: string) => request<MutationPayload>('POST', '/api/queue/search', { title }),
  cancel: (title: string) => request<MutationPayload>('POST', '/api/queue/cancel', { title }),
};

export function error_message(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something Went Wrong. Please Try Again.';
}
