import type { ReactNode } from 'react';
import { format_text } from '../../shared/utils/format_text';
import { Marquee } from './marquee';
import { Row } from './row';
import './page_head.css';

interface PageHeadProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHead({ title, subtitle, actions }: PageHeadProps) {
  return (
    <div className="page_head">
      <div className="page_head_text">
        <h1 className="page_head_title">{format_text(title)}</h1>
        {subtitle ? <div className="page_head_subtitle">
            <Marquee>{format_text(subtitle)}</Marquee>
          </div> : null}
      </div>
      {actions ? <div className="page_head_actions">
          <Row justify="between">{actions}</Row>
        </div> : null}
    </div>
  );
}
