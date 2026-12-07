import { IconButton } from './button';

export function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <IconButton icon="chevron_left" label="Previous Page" disabled={page <= 1} onClick={() => onChange(page - 1)} />
      <span aria-live="polite">
        Page {page} Of {pages}
      </span>
      <IconButton icon="chevron_right" label="Next Page" disabled={page >= pages} onClick={() => onChange(page + 1)} />
    </nav>
  );
}
