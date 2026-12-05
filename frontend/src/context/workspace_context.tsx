import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, error_message } from '../lib/api';
import type { QueuePayload } from '../lib/types';

type Remote<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

interface WorkspaceValue {
  queue: Remote<QueuePayload>;
  title: string;
  set_title: (title: string) => void;
  reload: () => Promise<void>;
  apply: (payload: QueuePayload) => void;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [queue, set_queue] = useState<Remote<QueuePayload>>({ status: 'loading' });
  const [title, set_title] = useState('');

  const reload = useCallback(async () => {
    set_queue({ status: 'loading' });
    try {
      set_queue({ status: 'ready', data: await api.queue() });
    } catch (error) {
      set_queue({ status: 'error', message: error_message(error) });
    }
  }, []);

  const apply = useCallback((payload: QueuePayload) => set_queue({ status: 'ready', data: payload }), []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const value = useMemo(() => ({ queue, title, set_title, reload, apply }), [queue, title, reload, apply]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function use_workspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('use_workspace needs a WorkspaceProvider');
  return value;
}
