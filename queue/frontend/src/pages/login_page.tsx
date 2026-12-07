import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthCard } from '../components/auth/auth_card';
import { PasswordField } from '../components/auth/password_field';
import { Button } from '../components/common/button';
import { Row } from '../components/common/row';
import { TextField } from '../components/common/text_field';
import { use_toast } from '../components/common/toast';
import { ApiError } from '../services/api_service';
import { use_auth } from '../state/auth_context';
import { collect_errors, handle_form_error, required_error, type FormErrors } from '../shared/utils/form_helpers';
import './login_page.css';

export function LoginPage() {
  const { login } = use_auth();
  const { notify } = use_toast();
  const [username, set_username] = useState('');
  const [password, set_password] = useState('');
  const [errors, set_errors] = useState<FormErrors>({});
  const [submitting, set_submitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const found = collect_errors({
      username: required_error(username, 'Username or email'),
      password: required_error(password, 'Password'),
    });
    set_errors(found);
    if (Object.keys(found).length > 0) return;
    set_submitting(true);
    try {
      await login(username, password);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) set_errors({ password: error.message });
      else handle_form_error(error, set_errors, notify);
      set_submitting(false);
    }
  };

  return (
    <AuthCard
      title="Welcome Back"
      subtitle="Log in to your clinic station"
      footer={
        <p>
          Waiting for your turn? <Link to="/board">Open the board</Link>
        </p>
      }
    >
      <form className="login_form" onSubmit={submit} noValidate>
        <TextField label="Username or Email" name="username" value={username} on_change={set_username} error={errors.username} autocomplete="username" />
        <PasswordField label="Password" name="password" value={password} on_change={set_password} error={errors.password} autocomplete="current-password" />
        <Row justify="between">
          <Button type="submit" variant="primary" loading={submitting}>
            Log In
          </Button>
        </Row>
      </form>
    </AuthCard>
  );
}
