import type { ReactNode } from 'react';
import './form_grid.css';

export function FormGrid({ children }: { children: ReactNode }) {
  return <div className="form_grid">{children}</div>;
}

interface FormCellProps {
  children: ReactNode;
  full?: boolean;
}

export function FormCell({ children, full = false }: FormCellProps) {
  return <div className={full ? 'form_cell form_cell_full' : 'form_cell'}>{children}</div>;
}
