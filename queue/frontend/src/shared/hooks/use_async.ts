import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, is_abort_error } from '../../services/api_service';

export type AsyncStatus = 'loading' | 'error' | 'success';

export interface AsyncState<T> {
  status: AsyncStatus;
  data: T | null;
  error: ApiError | null;
  refreshing: boolean;
  reload: () => void;
  refresh: () => void;
}

export function use_async<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
): AsyncState<T> {
  const [status, set_status] = useState<AsyncStatus>('loading');
  const [data, set_data] = useState<T | null>(null);
  const [error, set_error] = useState<ApiError | null>(null);
  const [refreshing, set_refreshing] = useState(false);
  const [version, set_version] = useState(0);
  const loader_ref = useRef(loader);
  loader_ref.current = loader;
  const has_data = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    set_refreshing(true);
    if (!has_data.current) set_status('loading');
    loader_ref
      .current(controller.signal)
      .then((result) => {
        has_data.current = true;
        set_data(result);
        set_error(null);
        set_status('success');
        set_refreshing(false);
      })
      .catch((caught: unknown) => {
        if (is_abort_error(caught) || controller.signal.aborted) return;
        has_data.current = false;
        set_error(
          caught instanceof ApiError ? caught : new ApiError(0, 'unknown_error', 'Something went wrong. Try again.'),
        );
        set_status('error');
        set_refreshing(false);
      });
    return () => controller.abort();
  }, [version, ...deps]);

  const reload = useCallback(() => {
    has_data.current = false;
    set_version((value) => value + 1);
  }, []);

  const refresh = useCallback(() => {
    set_version((value) => value + 1);
  }, []);

  return { status, data, error, refreshing, reload, refresh };
}
