import type { ApiError } from '../../services/api_service';
import { format_text } from '../../shared/utils/format_text';
import { Button } from './button';
import { Icon } from './icon';
import './error_state.css';

interface ErrorStateProps {
  error: ApiError | null;
  on_retry: () => void;
}

export function ErrorState({ error, on_retry }: ErrorStateProps) {
  const title = error?.code === 'network_error' || error?.code === 'timeout' ? 'Server Not Reached' : 'Could Not Load';
  const body = error?.message ?? 'Something went wrong. Try again.';
  return (
    <div className="error_state" role="alert">
      <span className="error_state_badge">
        <Icon name="alert" large />
      </span>
      <h2 className="error_state_title">{format_text(title)}</h2>
      <p className="error_state_body">{format_text(body)}</p>
      <Button icon="refresh" onClick={on_retry}>
        Try Again
      </Button>
    </div>
  );
}
