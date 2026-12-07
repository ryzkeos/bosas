import { IconButton } from './icon_button';
import { TextField } from './text_field';
import './search_bar.css';

interface SearchBarProps {
  label: string;
  value: string;
  on_change: (value: string) => void;
  filters_open: boolean;
  on_toggle_filters: () => void;
  filters_id: string;
}

export function SearchBar({ label, value, on_change, filters_open, on_toggle_filters, filters_id }: SearchBarProps) {
  return (
    <div className="search_bar">
      <div className="search_bar_field">
        <TextField
          label={label}
          type="search"
          name="search"
          value={value}
          on_change={on_change}
          trailing_count={1}
          trailing={<IconButton icon="search" label="Search" tabIndex={-1} aria-hidden={undefined} />}
        />
      </div>
      <IconButton
        icon="filter"
        label="Filters"
        className="search_bar_filter"
        aria-expanded={filters_open}
        aria-controls={filters_id}
        onClick={on_toggle_filters}
      />
    </div>
  );
}
