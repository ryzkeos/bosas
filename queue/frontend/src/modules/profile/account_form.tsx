import { useId, useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/common/button';
import { Row } from '../../components/common/row';
import { SectionHead } from '../../components/common/section_head';
import { TextField } from '../../components/common/text_field';
import { use_toast } from '../../components/common/toast';
import { auth_service } from '../../services/data_services';
import { collect_errors, handle_form_error, required_error, type FormErrors } from '../../shared/utils/form_helpers';
import { use_auth } from '../../state/auth_context';
import type { AuthUser } from '../../types';

export function AccountForm({ user }: { user: AuthUser }) {
  const { refresh_user } = use_auth();
  const { notify } = use_toast();
  const heading_id = useId();
  const [full_name, set_full_name] = useState(user.full_name);
  const [username, set_username] = useState(user.username);
  const [email, set_email] = useState(user.email);
  const [errors, set_errors] = useState<FormErrors>({});
  const [busy, set_busy] = useState(false);
  const guard = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (guard.current) return;
    const found = collect_errors({
      full_name: required_error(full_name, 'Full name'),
      username: required_error(username, 'Username'),
      email: required_error(email, 'Email'),
    });
    set_errors(found);
    if (Object.keys(found).length > 0) return;
    guard.current = true;
    set_busy(true);
    try {
      await auth_service.update_account({ full_name, username, email });
      await refresh_user();
      notify('Account Saved');
    } catch (error) {
      handle_form_error(error, set_errors, notify);
    } finally {
      guard.current = false;
      set_busy(false);
    }
  };

  return (
    <section className="profile_card" aria-labelledby={heading_id}>
      <div id={heading_id}>
        <SectionHead title="Account" />
      </div>
      <form className="profile_card_form" onSubmit={submit} noValidate>
        <div>
          <TextField label="Full Name" name="full_name" value={full_name} on_change={set_full_name} error={errors.full_name} max_length={80} />
          <TextField label="Username" name="username" value={username} on_change={set_username} error={errors.username} autocomplete="username" max_length={30} />
          <TextField label="Email" name="email" type="email" value={email} on_change={set_email} error={errors.email} autocomplete="email" max_length={120} />
        </div>
        <Row justify="between" className="profile_card_actions">
          <Button type="submit" variant="primary" icon="check" loading={busy}>
            Save Account
          </Button>
        </Row>
      </form>
    </section>
  );
}
