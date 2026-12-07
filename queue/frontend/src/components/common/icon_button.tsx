import type { ButtonHTMLAttributes } from 'react';
import { format_text } from '../../shared/utils/format_text';
import { Icon, type IconName } from './icon';
import './icon_button.css';

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  icon: IconName;
  label: string;
  tone?: 'default' | 'danger';
  disabled_reason?: string;
}

export function IconButton({
  icon,
  label,
  tone = 'default',
  disabled_reason,
  disabled,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const text = format_text(label);
  return (
    <button
      {...rest}
      type={type}
      className={`icon_button icon_button_${tone}${className ? ` ${className}` : ''}`}
      aria-label={text}
      title={disabled && disabled_reason ? format_text(disabled_reason) : text}
      disabled={disabled}
    >
      <Icon name={icon} />
    </button>
  );
}
