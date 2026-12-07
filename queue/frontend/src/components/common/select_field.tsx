import { useId } from 'react';
import type { SelectOption } from '../../types';
import { format_text } from '../../shared/utils/format_text';
import { Icon } from './icon';
import './select_field.css';

interface SelectFieldProps {
  label: string;
  value: string;
  on_change: (value: string) => void;
  options: SelectOption[];
  name?: string;
  error?: string;
  disabled?: boolean;
  allow_empty?: boolean;
}

export function SelectField({
  label,
  value,
  on_change,
  options,
  name,
  error,
  disabled,
  allow_empty = true,
}: SelectFieldProps) {
  const id = useId();
  const error_id = `${id}_error`;
  return (
    <div
      className="select_field"
      data-invalid={error ? '' : undefined}
      data-has_value={value !== '' ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      <div className="select_field_control">
        <select
          id={id}
          name={name}
          value={value}
          disabled={disabled}
          className="select_field_input"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? error_id : undefined}
          onChange={(event) => on_change(event.target.value)}
        >
          {allow_empty ? <option value="" /> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <label className="select_field_label" htmlFor={id}>
          {format_text(label)}
        </label>
        <span className="select_field_chevron">
          <Icon name="chevron_down" />
        </span>
      </div>
      <p className="select_field_error" id={error_id}>
        {error ? format_text(error) : ''}
      </p>
    </div>
  );
}
