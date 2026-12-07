import { useRef, useState, type FormEvent } from 'react';
import { AuthLayout, focus_first_error } from '../components/auth_layout';
import { Button } from '../components/button';
import { PasswordField, TextField } from '../components/fields';
import { Icon } from '../components/icons';
import { use_auth } from '../context/auth_context';
import { error_message } from '../lib/api';
import { Link } from '../lib/router';

export function LoginPage() {
  const { login } = use_auth();
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [show, set_show] = useState(false);
  const [errors, set_errors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, set_busy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (email.trim() === '') next.email = 'Email Is Required';
    if (password === '') next.password = 'Password Is Required';
    set_errors(next);
    if (Object.keys(next).length > 0) {
      focus_first_error(form.current);
      return;
    }
    set_busy(true);
    try {
      await login(email.trim(), password);
    } catch (error) {
      set_errors({ form: error_message(error) });
      set_busy(false);
    }
  };

  return (
    <AuthLayout label="Log In" title="Welcome Back" subtitle="Log In To Manage The Song Queue" form_ref={form} on_submit={submit}>
      {errors.form ? (
        <p className="form_error" role="alert">
          <Icon name="alert" size={16} />
          {errors.form}
        </p>
      ) : null}
      <TextField name="email" label="Email" type="email" input_mode="email" autocomplete="username" value={email} onChange={set_email} error={errors.email} disabled={busy} />
      <PasswordField name="password" label="Password" autocomplete="current-password" value={password} onChange={set_password} error={errors.password} disabled={busy} show={show} onToggle={() => set_show((value) => !value)} />
      <Button variant="primary" type="submit" icon="arrow_right" loading={busy} loading_label="Logging In..." className="button_wide">
        Log In
      </Button>
      <p className="auth_switch">
        No Account Yet? <Link to="/signup">Sign Up</Link>
      </p>
    </AuthLayout>
  );
}
