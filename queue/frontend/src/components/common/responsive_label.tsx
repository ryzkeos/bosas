import { format_text } from '../../shared/utils/format_text';
import './responsive_label.css';

interface ResponsiveLabelProps {
  long: string;
  short: string;
}

export function ResponsiveLabel({ long, short }: ResponsiveLabelProps) {
  return (
    <span className="responsive_label">
      <span className="responsive_label_long">{format_text(long)}</span>
      <span className="responsive_label_short" aria-hidden="true">
        {format_text(short)}
      </span>
    </span>
  );
}
