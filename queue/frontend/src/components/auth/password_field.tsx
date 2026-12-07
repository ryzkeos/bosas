import { useState } from 'react';
import { IconButton } from '../common/icon_button';
import { TextField } from '../common/text_field';
import { PasswordHelpDialog } from './password_help_dialog';

interface PasswordFieldProps {
  label: string;
  value: string;
  on_change: (value: string) => void;
  error?: string;
  autocomplete?: string;
  name?: string;
}

export function PasswordField({ label, value, on_change, error, autocomplete, name }: PasswordFieldProps) {
  const [visible, set_visible] = useState(false);
  const [help_open, set_help_open] = useState(false);
  return (
    <>
      <TextField
        label={label}
        name={name}
        type={visible ? 'text' : 'password'}
        value={value}
        on_change={on_change}
        error={error}
        autocomplete={autocomplete}
        max_length={72}
        trailing_count={2}
        trailing={
          <>
            <IconButton icon="help" label="Password Help" onClick={() => set_help_open(true)} />
            <IconButton
              icon={visible ? 'eye_off' : 'eye'}
              label={visible ? 'Hide Password' : 'Show Password'}
              aria-pressed={visible}
              onClick={() => set_visible((current) => !current)}
            />
          </>
        }
      />
      {help_open ? <PasswordHelpDialog on_close={() => set_help_open(false)} /> : null}
    </>
  );
}
