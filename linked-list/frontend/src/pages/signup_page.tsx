import { useRef, useState, type FormEvent } from 'react';
import { AuthLayout, focus_first_error } from '../components/auth_layout';
import { Button } from '../components/button';
import { PasswordField, TextField } from '../components/fields';
import { Icon } from '../components/icons';
import { use_auth } from '../context/auth_context';
import { error_message } from '../lib/api';
import { Link } from '../lib/router';

type Errors = { name?: string; email?: string; password?: string; confirm?: string; form?: string };

export function SignupPage() {
  const { signup } = use_auth();
  const [name, set_name] = useState('');
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [confirm, set_confirm] = useState('');
  const [show, set_show] = useState(false);
  const [errors, set_errors] = useState<Errors>({});
  const [busy, set_busy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (name.trim() === '') next.name = 'Name Is Required';
    if (email.trim() === '') next.email = 'Email Is Required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter A Valid Email';
    if (password.length < 8 || password.length > 100) next.password = 'Use 8 To 100 Characters';
    if (confirm !== password) next.confirm = 'Passwords Do Not Match';
    set_errors(next);
    if (Object.keys(next).length > 0) {
      focus_first_error(form.current);
      return;
    }
    set_busy(true);
    try {
      await signup(name.trim(), email.trim(), password);
    } catch (error) {
      set_errors({ form: error_message(error) });
      set_busy(false);
    }
  };

  return (
    <AuthLayout label="Sign Up" title="Create Your Account" subtitle="Sign Up To View The Queue And Request Songs" form_ref={form} on_submit={submit}>
      {errors.form ? (
        <p className="form_error" role="alert">
          <Icon name="alert" size={16} />
          {errors.form}
        </p>
      ) : null}
      <TextField name="name" label="Name" autocomplete="name" max_length={60} value={name} onChange={set_name} error={errors.name} disabled={busy} />
      <TextField name="email" label="Email" type="email" input_mode="email" autocomplete="username" value={email} onChange={set_email} error={errors.email} disabled={busy} />
      <PasswordField name="password" label="Password" autocomplete="new-password" hint="Use 8 To 100 Characters" value={password} onChange={set_password} error={errors.password} disabled={busy} show={show} onToggle={() => set_show((value) => !value)} />
      <PasswordField name="confirm" label="Confirm Password" autocomplete="new-password" value={confirm} onChange={set_confirm} error={errors.confirm} disabled={busy} show={show} onToggle={() => set_show((value) => !value)} />
      <Button variant="primary" type="submit" icon="arrow_right" loading={busy} loading_label="Creating Account..." className="button_wide">
        Sign Up
      </Button>
      <p className="auth_switch">
        Have An Account? <Link to="/login">Log In</Link>
      </p>
    </AuthLayout>
  );
}
