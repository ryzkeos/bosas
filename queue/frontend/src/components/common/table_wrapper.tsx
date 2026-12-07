import type { ReactNode } from 'react';
import { format_text } from '../../shared/utils/format_text';
import './table_wrapper.css';

interface TableWrapperProps {
  label: string;
  children: ReactNode;
}

export function TableWrapper({ label, children }: TableWrapperProps) {
  return (
    <div className="table_wrapper" role="region" aria-label={format_text(label)} tabIndex={0}>
      {children}
    </div>
  );
}
