import type { ReactNode } from 'react';
import type { AsyncState } from '../../shared/hooks/use_async';
import { ErrorState } from './error_state';
import './async_view.css';

interface AsyncViewProps<T> {
  state: AsyncState<T>;
  skeleton: ReactNode;
  empty: ReactNode;
  is_empty: (data: T) => boolean;
  children: (data: T) => ReactNode;
}

export function AsyncView<T>({ state, skeleton, empty, is_empty, children }: AsyncViewProps<T>) {
  let content: ReactNode;
  if (state.status === 'loading' || (state.status === 'success' && state.data === null)) {
    content = skeleton;
  } else if (state.status === 'error') {
    content = <ErrorState error={state.error} on_retry={state.reload} />;
  } else if (state.data !== null && is_empty(state.data)) {
    content = empty;
  } else if (state.data !== null) {
    content = children(state.data);
  }
  return (
    <div className="async_view" data-refreshing={state.refreshing && state.status === 'success' ? '' : undefined}>
      {content}
    </div>
  );
}
