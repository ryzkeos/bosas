import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { format_text } from '../../shared/utils/format_text';
import { Icon, type IconName } from './icon';
import './button.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  icon?: IconName;
  loading?: boolean;
  disabled_reason?: string;
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  icon,
  loading = false,
  disabled_reason,
  disabled,
  children,
  className,
  type = 'button',
  title,
  ...rest
}: ButtonProps) {
  const is_disabled = Boolean(disabled) || loading;
  const label = typeof children === 'string' ? format_text(children) : children;
  return (
    <button
      {...rest}
      type={type}
      className={`button button_${variant}${className ? ` ${className}` : ''}`}
      disabled={is_disabled}
      aria-busy={loading || undefined}
      title={disabled && disabled_reason ? format_text(disabled_reason) : title}
    >
      {loading ? <span className="button_spinner" aria-hidden="true" /> : icon ? <Icon name={icon} /> : null}
      <span className="button_label">{label}</span>
    </button>
  );
}
