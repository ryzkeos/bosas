import { useState } from 'react';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { ApiError, api, error_message } from '../lib/api';
import { Button } from './button';
import { PasswordField, TextField } from './fields';
import { Icon } from './icons';

export function DetailsForm({ onSaved }: { onSaved: () => void }) {
  const { user, update_user } = use_auth();
  const { notify } = use_ui();
  const [name, set_name] = useState(user?.name ?? '');
  const [email, set_email] = useState(user?.email ?? '');
  const [errors, set_errors] = useState<{ name?: string; email?: string; form?: string }>({});
  const [busy, set_busy] = useState(false);

  if (!user) return null;
  const dirty = name.trim() !== user.name || email.trim().toLowerCase() !== user.email;

  const submit = async () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Name Is Required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter A Valid Email';
    set_errors(next);
    if (Object.keys(next).length > 0) return;
    set_busy(true);
    try {
      const result = await api.update_profile({ name: name.trim(), email: email.trim() });
      update_user(result.user);
      set_name(result.user.name);
      set_email(result.user.email);
      notify('success', 'Profile Updated');
      onSaved();
    } catch (error) {
      set_errors({ form: error_message(error) });
    } finally {
      set_busy(false);
    }
  };

  const reset = () => {
    set_name(user.name);
    set_email(user.email);
    set_errors({});
  };

  return (
    <section className="panel" aria-labelledby="details_title">
      <h2 id="details_title" className="section_title">
        Your Details
      </h2>
      <form
        className="form_grid"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        noValidate
      >
        {errors.form ? (
          <p className="form_error" role="alert">
            <Icon name="alert" size={16} />
            {errors.form}
          </p>
        ) : null}
        <TextField name="name" label="Full Name" value={name} onChange={(value) => { set_name(value); set_errors({}); }} error={errors.name} max_length={60} autocomplete="name" />
        <TextField name="email" label="Email" type="email" input_mode="email" value={email} onChange={(value) => { set_email(value); set_errors({}); }} error={errors.email} autocomplete="email" />
        <div className="form_actions">
          <Button onClick={reset} disabled={busy || !dirty}>
            Reset
          </Button>
          <Button type="submit" variant="primary" icon="save" loading={busy} loading_label="Saving..." disabled={!dirty}>
            Save Changes
          </Button>
        </div>
      </form>
    </section>
  );
}

export function PasswordForm({ onChanged }: { onChanged: () => void }) {
  const { notify } = use_ui();
  const [form, set_form] = useState({ current: '', next: '', confirm: '' });
  const [errors, set_errors] = useState<{ current?: string; next?: string; confirm?: string; form?: string }>({});
  const [show, set_show] = useState(false);
  const [busy, set_busy] = useState(false);

  const change = (key: keyof typeof form, value: string) => {
    set_form((current) => ({ ...current, [key]: value }));
    set_errors({});
  };

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.current) next.current = 'Enter Your Current Password';
    if (form.next.length < 8) next.next = 'Use At Least 8 Characters';
    else if (form.next === form.current) next.next = 'Choose A Different Password';
    if (form.confirm !== form.next) next.confirm = 'Passwords Do Not Match';
    set_errors(next);
    if (Object.keys(next).length > 0) return;
    set_busy(true);
    try {
      await api.change_password(form.current, form.next);
      set_form({ current: '', next: '', confirm: '' });
      set_show(false);
      notify('success', 'Password Changed');
      onChanged();
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) set_errors({ current: error.message });
      else set_errors({ form: error_message(error) });
    } finally {
      set_busy(false);
    }
  };

  const toggle = () => set_show((value) => !value);

  return (
    <section className="panel" aria-labelledby="password_title">
      <h2 id="password_title" className="section_title">
        Change Password
      </h2>
      <form
        className="form_grid"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        noValidate
      >
        {errors.form ? (
          <p className="form_error" role="alert">
            <Icon name="alert" size={16} />
            {errors.form}
          </p>
        ) : null}
        <PasswordField name="current_password" label="Current Password" autocomplete="current-password" value={form.current} onChange={(value) => change('current', value)} error={errors.current} show={show} onToggle={toggle} />
        <PasswordField name="new_password" label="New Password" autocomplete="new-password" value={form.next} onChange={(value) => change('next', value)} error={errors.next} hint="At least 8 characters" show={show} onToggle={toggle} />
        <PasswordField name="confirm_password" label="Confirm New Password" autocomplete="new-password" value={form.confirm} onChange={(value) => change('confirm', value)} error={errors.confirm} show={show} onToggle={toggle} />
        <div className="form_actions">
          <Button type="submit" variant="primary" icon="key" loading={busy} loading_label="Updating...">
            Update Password
          </Button>
        </div>
      </form>
    </section>
  );
}
