import { useId } from 'react';
import type { SelectOption } from '../../types';
import { format_text } from '../../shared/utils/format_text';
import './segmented_control.css';

interface SegmentedControlProps {
  label: string;
  options: SelectOption[];
  value: string;
  on_change: (value: string) => void;
  disabled?: boolean;
  error?: string;
}

export function SegmentedControl({ label, options, value, on_change, disabled, error }: SegmentedControlProps) {
  const name = useId();
  const error_id = `${name}_error`;
  return (
    <fieldset className="segmented_control" disabled={disabled} aria-describedby={error ? error_id : undefined}>
      <legend className="segmented_control_legend">{format_text(label)}</legend>
      <div className="segmented_control_track">
        {options.map((option) => (
          <label key={option.value} className="segmented_control_option">
            <input
              type="radio"
              className="segmented_control_input visually_hidden"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => on_change(option.value)}
            />
            <span className="segmented_control_text">{format_text(option.label)}</span>
          </label>
        ))}
      </div>
      <p className="segmented_control_error" id={error_id}>
        {error ? format_text(error) : ''}
      </p>
    </fieldset>
  );
}
