import { Link } from 'react-router-dom';
import { format_money } from '../lib/format';
import type { Inclusion } from '../lib/types';
import { Avatar } from './avatar';
import { EditIcon, TrashIcon } from './icons';

interface InclusionRowProps {
  inclusion: Inclusion;
  is_busy?: boolean;
  on_edit?: () => void;
  on_delete?: () => void;
}

export function InclusionRow({ inclusion, is_busy = false, on_edit, on_delete }: InclusionRowProps) {
  const sub = inclusion.description || 'No Description';
  return (
    <li className="inclusion_row">
      <Avatar name={inclusion.name} url={inclusion.image_url} size="md" />
      <div className="inclusion_main">
        <Link to={`/inclusions/${inclusion.id}`} className="inclusion_title" title={inclusion.name}>{inclusion.name}</Link>
        <p className="inclusion_sub" title={sub}>{sub}</p>
      </div>
      <div className="inclusion_side">
        <span className="inclusion_stock">{`${format_money(inclusion.price_php)} per ${inclusion.unit}`}</span>
        {on_edit && (
          <button type="button" className="icon_button" onClick={on_edit} disabled={is_busy} aria-label={`Edit ${inclusion.name}`}><EditIcon /></button>
        )}
        {on_delete && (
          <button type="button" className="icon_button" onClick={on_delete} disabled={is_busy} aria-label={`Delete ${inclusion.name}`}><TrashIcon /></button>
        )}
      </div>
    </li>
  );
}
