import type { ReactNode } from 'react';
import { format_text } from '../../shared/utils/format_text';
import { Icon } from './icon';
import './banner.css';

interface BannerProps {
  tone?: 'info' | 'warning' | 'error' | 'success';
  children: ReactNode;
}

const BANNER_ICONS = { info: 'info', warning: 'alert', error: 'alert', success: 'check_circle' } as const;

export function Banner({ tone = 'info', children }: BannerProps) {
  return (
    <div className={`banner banner_${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={BANNER_ICONS[tone]} />
      <p className="banner_text">{typeof children === 'string' ? format_text(children) : children}</p>
    </div>
  );
}
