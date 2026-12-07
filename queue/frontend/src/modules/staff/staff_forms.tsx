import { useRef, useState, type FormEvent } from 'react';
import { PasswordField } from '../../components/auth/password_field';
import { FormCell, FormGrid } from '../../components/common/form_grid';
import { SegmentedControl } from '../../components/common/segmented_control';
import { TextField } from '../../components/common/text_field';
import { use_toast } from '../../components/common/toast';
import { STAFF_ROLE_OPTIONS } from '../../shared/constants/option_labels';
import { collect_errors, handle_form_error, required_error, type FormErrors } from '../../shared/utils/form_helpers';

interface BaseProps {
  form_id: string;
  on_submit: (body: Record<string, unknown>) => Promise<void>;
  on_busy_change?: (busy: boolean) => void;
}

export function StaffForm({ form_id, on_submit, on_busy_change }: BaseProps) {
  const { notify } = use_toast();
  const [role, set_role] = useState('desk');
  const [full_name, set_full_name] = useState('');
  const [username, set_username] = useState('');
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [errors, set_errors] = useState<FormErrors>({});
  const busy = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    const found = collect_errors({
      full_name: required_error(full_name, 'Full name'),
      username: required_error(username, 'Username'),
      email: required_error(email, 'Email'),
      password: required_error(password, 'Password'),
    });
    set_errors(found);
    if (Object.keys(found).length > 0) return;
    busy.current = true;
    on_busy_change?.(true);
    try {
      await on_submit({ role, full_name, username, email, password });
    } catch (error) {
      handle_form_error(error, set_errors, notify);
    } finally {
      busy.current = false;
      on_busy_change?.(false);
    }
  };

  return (
    <form id={form_id} onSubmit={submit} noValidate>
      <FormGrid>
        <FormCell full>
          <SegmentedControl label="Role" options={STAFF_ROLE_OPTIONS} value={role} on_change={set_role} />
        </FormCell>
        <FormCell full>
          <TextField label="Full Name" name="full_name" value={full_name} on_change={set_full_name} error={errors.full_name} max_length={80} />
        </FormCell>
        <FormCell>
          <TextField label="Username" name="username" value={username} on_change={set_username} error={errors.username} autocomplete="off" />
        </FormCell>
        <FormCell>
          <TextField label="Email" name="email" type="email" value={email} on_change={set_email} error={errors.email} autocomplete="off" />
        </FormCell>
        <FormCell full>
          <PasswordField label="Password" name="password" value={password} on_change={set_password} error={errors.password} autocomplete="new-password" />
        </FormCell>
      </FormGrid>
    </form>
  );
}

export function ResetPasswordForm({ form_id, on_submit, on_busy_change }: BaseProps) {
  const { notify } = use_toast();
  const [password, set_password] = useState('');
  const [errors, set_errors] = useState<FormErrors>({});
  const busy = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    const found = collect_errors({ password: required_error(password, 'New password') });
    set_errors(found);
    if (Object.keys(found).length > 0) return;
    busy.current = true;
    on_busy_change?.(true);
    try {
      await on_submit({ password });
    } catch (error) {
      handle_form_error(error, set_errors, notify);
    } finally {
      busy.current = false;
      on_busy_change?.(false);
    }
  };

  return (
    <form id={form_id} onSubmit={submit} noValidate>
      <PasswordField label="New Password" name="password" value={password} on_change={set_password} error={errors.password} autocomplete="new-password" />
    </form>
  );
}
