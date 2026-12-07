import type { StatusTone } from '../../shared/constants/option_labels';
import { format_text } from '../../shared/utils/format_text';
import { Icon, type IconName } from './icon';
import './status_tag.css';

const TONE_ICONS: Record<StatusTone, IconName> = {
  neutral: 'info',
  info: 'clock',
  success: 'check_circle',
  warning: 'alert',
  error: 'close',
};

interface StatusTagProps {
  label: string;
  tone: StatusTone;
}

export function StatusTag({ label, tone }: StatusTagProps) {
  return (
    <span className={`status_tag status_tag_${tone}`}>
      <Icon name={TONE_ICONS[tone]} />
      <span>{format_text(label)}</span>
    </span>
  );
}
