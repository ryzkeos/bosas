import type { ReactNode } from 'react';
import { format_text } from '../../shared/utils/format_text';
import { Icon, type IconName } from './icon';
import { Row } from './row';
import './empty_state.css';

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
  framed?: boolean;
}

export function EmptyState({ icon = 'inbox', title, body, action, framed = true }: EmptyStateProps) {
  return (
    <div className={framed ? 'empty_state' : 'empty_state empty_state_bare'}>
      <span className="empty_state_badge">
        <Icon name={icon} large />
      </span>
      <h2 className="empty_state_title">{format_text(title)}</h2>
      {body ? <p className="empty_state_body">{format_text(body)}</p> : null}
      {action ? (
        <div className="empty_state_action">
          <Row justify="center">{action}</Row>
        </div>
      ) : null}
    </div>
  );
}
