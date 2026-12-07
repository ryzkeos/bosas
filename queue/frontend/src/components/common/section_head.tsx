import type { ReactNode } from 'react';
import { format_text } from '../../shared/utils/format_text';
import './section_head.css';

interface SectionHeadProps {
  title: string;
  note?: ReactNode;
}

export function SectionHead({ title, note }: SectionHeadProps) {
  return (
    <div className="section_head">
      <h2 className="section_head_title">{format_text(title)}</h2>
      {note ? <div className="section_head_note">{note}</div> : null}
    </div>
  );
}
