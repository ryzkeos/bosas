import { useId, useRef, useState, type FormEvent } from 'react';
import { PasswordField } from '../../components/auth/password_field';
import { Button } from '../../components/common/button';
import { Row } from '../../components/common/row';
import { SectionHead } from '../../components/common/section_head';
import { use_toast } from '../../components/common/toast';
import { auth_service } from '../../services/data_services';
import { collect_errors, handle_form_error, required_error, type FormErrors } from '../../shared/utils/form_helpers';

export function PasswordForm() {
  const { notify } = use_toast();
  const heading_id = useId();
  const [current, set_current] = useState('');
  const [next, set_next] = useState('');
  const [confirm, set_confirm] = useState('');
  const [errors, set_errors] = useState<FormErrors>({});
  const [busy, set_busy] = useState(false);
  const guard = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (guard.current) return;
    const found = collect_errors({
      current_password: required_error(current, 'Current password'),
      new_password: required_error(next, 'New password'),
      confirm: next !== confirm ? 'Passwords do not match' : undefined,
    });
    set_errors(found);
    if (Object.keys(found).length > 0) return;
    guard.current = true;
    set_busy(true);
    try {
      await auth_service.change_password({ current_password: current, new_password: next });
      notify('Password Changed');
      set_current('');
      set_next('');
      set_confirm('');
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
        <SectionHead title="Password" />
      </div>
      <form className="profile_card_form" onSubmit={submit} noValidate>
        <div>
          <PasswordField label="Current Password" name="current_password" value={current} on_change={set_current} error={errors.current_password} autocomplete="current-password" />
          <PasswordField label="New Password" name="new_password" value={next} on_change={set_next} error={errors.new_password} autocomplete="new-password" />
          <PasswordField label="Confirm Password" name="confirm" value={confirm} on_change={set_confirm} error={errors.confirm} autocomplete="new-password" />
        </div>
        <Row justify="between" className="profile_card_actions">
          <Button type="submit" variant="primary" icon="lock" loading={busy}>
            Change Password
          </Button>
        </Row>
      </form>
    </section>
  );
}
