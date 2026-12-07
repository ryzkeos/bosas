import type { ReactNode } from 'react';
import type { Remote } from '../hooks/use_remote';
import { Button } from './button';
import { Skeleton, StatePanel } from './state_panel';

interface RemoteBoundaryProps<T> {
  state: Remote<T>;
  title: string;
  onRetry: () => void;
  skeleton_height?: string;
  children: (data: T) => ReactNode;
}

export function RemoteBoundary<T>({ state, title, onRetry, skeleton_height = '8rem', children }: RemoteBoundaryProps<T>) {
  if (state.status === 'loading') {
    return (
      <div className="skeleton_stack" role="status" aria-label={`Loading ${title}`}>
        <Skeleton height="2.5rem" />
        <Skeleton height={skeleton_height} />
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <StatePanel
        kind="error"
        title={`Could Not Load ${title}`}
        message={state.message}
        action={
          <Button variant="primary" onClick={onRetry}>
            Try Again
          </Button>
        }
      />
    );
  }
  return <>{children(state.data)}</>;
}
