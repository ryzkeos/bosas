import type { ReactNode } from 'react';
import './row.css';

type Justify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';

interface RowProps {
  justify?: Justify;
  wrap?: boolean;
  fill?: boolean;
  equal?: boolean;
  as?: 'div' | 'ul' | 'ol';
  className?: string;
  label?: string;
  children: ReactNode;
}

export function Row({ justify = 'start', wrap = false, fill = false, equal = false, as = 'div', className, label, children }: RowProps) {
  const Tag = as;
  const classes = ['row', `row_${justify}`];
  if (wrap) classes.push('row_wrap');
  if (fill) classes.push('row_fill');
  if (equal) classes.push('row_equal');
  if (as !== 'div') classes.push('plain_list');
  if (className) classes.push(className);
  return (
    <Tag className={classes.join(' ')} aria-label={label}>
      {children}
    </Tag>
  );
}
