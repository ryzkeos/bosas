import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { format_text } from '../../shared/utils/format_text';
import { format_field_time } from '../../shared/utils/formatters';
import { Button } from './button';
import { Icon } from './icon';
import { Popover } from './popover';
import { Row } from './row';
import './text_field.css';
import './picker_field.css';
import './time_field.css';

interface Draft {
  hour: number;
  minute: number;
  pm: boolean;
}

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);
const DEFAULT_DRAFT: Draft = { hour: 9, minute: 0, pm: false };

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function to_draft(value: string): Draft {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return DEFAULT_DRAFT;
  const hours = Number(match[1]);
  return { hour: hours % 12 || 12, minute: Number(match[2]), pm: hours >= 12 };
}

function to_value(draft: Draft): string {
  return `${pad((draft.hour % 12) + (draft.pm ? 12 : 0))}:${pad(draft.minute)}`;
}

interface TimeFieldProps {
  label: string;
  value: string;
  on_change: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

export function TimeField({ label, value, on_change, error, disabled }: TimeFieldProps) {
  const id = useId();
  const [trigger, set_trigger] = useState<HTMLButtonElement | null>(null);
  const [open, set_open] = useState(false);
  const [draft, set_draft] = useState<Draft>(DEFAULT_DRAFT);
  const columns_ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => set_open(false), []);

  useEffect(() => {
    if (!open) return;
    columns_ref.current?.querySelectorAll<HTMLElement>('[aria-pressed="true"]').forEach((node) => {
      node.scrollIntoView({ block: 'nearest' });
    });
  }, [open]);

  const toggle = () => {
    if (disabled) return;
    if (!open) set_draft(to_draft(value));
    set_open((current) => !current);
  };

  const on_column_key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button'));
    const index = nodes.indexOf(document.activeElement as HTMLElement);
    nodes[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
  };

  return (
    <div
      className="text_field"
      data-invalid={error ? '' : undefined}
      data-float={value || open ? 'always' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      <div className="text_field_control">
        <button
          ref={set_trigger}
          type="button"
          className="text_field_input picker_field_trigger"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-labelledby={`${id}_label ${id}_value`}
          aria-describedby={error ? `${id}_error` : undefined}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          onClick={toggle}
        >
          <span className="picker_field_value" id={`${id}_value`}>
            {format_field_time(value)}
          </span>
        </button>
        <span className="text_field_label" id={`${id}_label`}>
          {format_text(label)}
        </span>
        <span className="text_field_picker_icon">
          <Icon name="clock" />
        </span>
      </div>
      <p className="text_field_error" id={`${id}_error`}>
        {error ? format_text(error) : ''}
      </p>
      <Popover anchor={trigger} open={open} on_close={close} label={`Pick ${label}`}>
        <div className="time_field_columns" ref={columns_ref}>
          <div className="time_field_column" role="group" aria-label="Hour" onKeyDown={on_column_key}>
            {HOURS.map((hour) => (
              <button
                key={hour}
                type="button"
                className="time_field_option"
                aria-pressed={draft.hour === hour}
                data-autofocus={draft.hour === hour ? '' : undefined}
                onClick={() => set_draft({ ...draft, hour })}
              >
                {hour}
              </button>
            ))}
          </div>
          <div className="time_field_column" role="group" aria-label="Minute" onKeyDown={on_column_key}>
            {MINUTES.map((minute) => (
              <button
                key={minute}
                type="button"
                className="time_field_option"
                aria-pressed={draft.minute === minute}
                onClick={() => set_draft({ ...draft, minute })}
              >
                {pad(minute)}
              </button>
            ))}
          </div>
          <div className="time_field_column" role="group" aria-label="AM or PM" onKeyDown={on_column_key}>
            {(['AM', 'PM'] as const).map((part) => (
              <button
                key={part}
                type="button"
                className="time_field_option"
                aria-pressed={draft.pm === (part === 'PM')}
                onClick={() => set_draft({ ...draft, pm: part === 'PM' })}
              >
                {part}
              </button>
            ))}
          </div>
        </div>
        <div className="time_field_footer">
          <Row justify="between">
            <Button
              variant="text"
              onClick={() => {
                on_change('');
                set_open(false);
              }}
            >
              Clear
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                on_change(to_value(draft));
                set_open(false);
              }}
            >
              Done
            </Button>
          </Row>
        </div>
      </Popover>
    </div>
  );
}
