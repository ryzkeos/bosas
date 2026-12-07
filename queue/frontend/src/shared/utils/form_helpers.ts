import { ApiError } from '../../services/api_service';

export type FormErrors = Record<string, string>;

type Notify = (message: string, tone?: 'success' | 'error' | 'info') => void;

export function required_error(value: string, label: string): string | undefined {
  return value.trim() ? undefined : `${label} is required`;
}

export function collect_errors(entries: Record<string, string | undefined>): FormErrors {
  const errors: FormErrors = {};
  for (const [key, message] of Object.entries(entries)) {
    if (message) errors[key] = message;
  }
  return errors;
}

export function handle_form_error(
  error: unknown,
  set_errors: (errors: FormErrors) => void,
  notify: Notify,
  field_map: Record<string, string> = {},
): void {
  if (!(error instanceof ApiError)) {
    notify('Something went wrong. Try again.', 'error');
    return;
  }
  const fields: FormErrors = {};
  for (const [key, message] of Object.entries(error.fields)) {
    fields[field_map[key] ?? key] = message;
  }
  if (Object.keys(fields).length > 0) set_errors(fields);
  if (error.code !== 'validation_error') notify(error.message, 'error');
}
