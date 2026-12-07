import { useCallback, useEffect, useRef, useState } from 'react';
import { error_message } from '../lib/api';

export type Remote<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

export function use_remote<T>(load: () => Promise<T>, key = '') {
  const [state, set_state] = useState<Remote<T>>({ status: 'loading' });
  const loader = useRef(load);
  const ticket = useRef(0);
  const has_data = useRef(false);
  loader.current = load;
  has_data.current = state.status === 'ready';

  const run = useCallback(async (quiet: boolean) => {
    const mine = ++ticket.current;
    if (!quiet) set_state({ status: 'loading' });
    try {
      const data = await loader.current();
      if (mine === ticket.current) set_state({ status: 'ready', data });
    } catch (error) {
      if (mine === ticket.current) set_state({ status: 'error', message: error_message(error) });
    }
  }, []);

  useEffect(() => {
    void run(has_data.current);
  }, [run, key]);

  const reload = useCallback(() => run(true), [run]);
  const retry = useCallback(() => run(false), [run]);
  return { state, reload, retry };
}
