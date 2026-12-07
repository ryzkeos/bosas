import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/api_config';

export class ApiError extends Error {
  status: number;
  code: string;
  fields: Record<string, string>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type QueryValue = string | number | boolean | undefined | null;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

let unauthorized_handler: (() => void) | null = null;

export function set_unauthorized_handler(handler: (() => void) | null): void {
  unauthorized_handler = handler;
}

export function is_abort_error(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function build_url(path: string, query?: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const text = params.toString();
  return `${API_BASE_URL}${path}${text ? `?${text}` : ''}`;
}

const GENERIC_MESSAGES: Record<string, string> = {
  server_error: 'The server had a problem. Try again in a moment.',
  bad_request: 'The request could not be read. Refresh the page and try again.',
};

export async function api_request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort('timeout'), REQUEST_TIMEOUT_MS);
  const outer = options.signal;
  const forward_abort = () => controller.abort(outer?.reason);
  outer?.addEventListener('abort', forward_abort);

  let response: Response;
  try {
    response = await fetch(build_url(path, options.query), {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: options.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (outer?.aborted) throw error;
    if (controller.signal.aborted) {
      throw new ApiError(0, 'timeout', 'The server took too long to answer. Try again.');
    }
    throw new ApiError(0, 'network_error', 'The server cannot be reached. Check your connection and try again.');
  } finally {
    window.clearTimeout(timeout);
    outer?.removeEventListener('abort', forward_abort);
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const detail = (payload as { error?: { code?: string; message?: string; fields?: Record<string, string> } } | null)
      ?.error;
    const code = detail?.code ?? 'unknown_error';
    const message =
      GENERIC_MESSAGES[code] ?? detail?.message ?? 'Something went wrong. Try again.';
    if (response.status === 401 && code === 'unauthorized' && path !== '/auth/login') {
      unauthorized_handler?.();
    }
    throw new ApiError(response.status, code, message, detail?.fields ?? {});
  }

  return payload as T;
}
