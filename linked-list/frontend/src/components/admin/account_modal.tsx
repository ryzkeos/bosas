import { useState } from 'react';
import { api, error_message } from '../../lib/api';
import type { Role, User } from '../../lib/types';
import { Button } from '../button';
import { PasswordField, SelectField, TextField } from '../fields';
import { Icon } from '../icons';
import { Modal } from '../modal';

const role_options: { value: Role; label: string }[] = [
  { value: 'user', label: 'Standard User' },
  { value: 'admin', label: 'Administrator' },
];

const status_options: { value: 'active' | 'disabled'; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'disabled', label: 'Disabled' },
];

interface AccountModalProps {
  account: User | null;
  is_self: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}

type Errors = { name?: string; email?: string; password?: string; form?: string };

export function AccountModal({ account, is_self, onClose, onSaved }: AccountModalProps) {
  const editing = account !== null;
  const [form, set_form] = useState({
    name: account?.name ?? '',
    email: account?.email ?? '',
    password: '',
    role: (account?.role ?? 'user') as Role,
    status: (account?.active === false ? 'disabled' : 'active') as 'active' | 'disabled',
  });
  const [errors, set_errors] = useState<Errors>({});
  const [show, set_show] = useState(false);
  const [busy, set_busy] = useState(false);

  const change = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    set_form((current) => ({ ...current, [key]: value }));
    set_errors((current) => ({ ...current, [key]: undefined, form: undefined }));
  };

  const submit = async () => {
    const next: Errors = {};
    if (!form.name.trim()) next.name = 'Name Is Required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter A Valid Email';
    if (!editing && form.password.length < 8) next.password = 'Use At Least 8 Characters';
    set_errors(next);
    if (Object.keys(next).length > 0) return;
    const name = form.name.trim();
    const email = form.email.trim();
    set_busy(true);
    try {
      if (account) {
        const patch: { name?: string; email?: string; role?: Role; active?: boolean } = {};
        if (name !== account.name) patch.name = name;
        if (email.toLowerCase() !== account.email) patch.email = email;
        if (form.role !== account.role) patch.role = form.role;
        if ((form.status === 'active') !== account.active) patch.active = form.status === 'active';
        if (Object.keys(patch).length === 0) {
          onClose();
          return;
        }
        await api.update_user(account.id, patch);
        onSaved('Account Updated');
      } else {
        await api.create_user({ name, email, password: form.password, role: form.role });
        onSaved('Account Created');
      }
    } catch (error) {
      set_errors({ form: error_message(error) });
      set_busy(false);
    }
  };

  return (
    <Modal
      title={editing ? 'Edit Account' : 'Add Account'}
      onClose={onClose}
      size="small"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" icon="check" onClick={() => void submit()} loading={busy} loading_label={editing ? 'Saving...' : 'Creating...'}>
            {editing ? 'Save' : 'Create'}
          </Button>
        </>
      }
    >
      <div className="form_grid">
        {errors.form ? (
          <p className="form_error" role="alert">
            <Icon name="alert" size={16} />
            {errors.form}
          </p>
        ) : null}
        <TextField name="name" label="Full Name" value={form.name} onChange={(value) => change('name', value)} error={errors.name} max_length={60} />
        <TextField name="email" label="Email" type="email" input_mode="email" autocomplete="off" value={form.email} onChange={(value) => change('email', value)} error={errors.email} />
        {editing ? null : (
          <PasswordField name="password" label="Password" autocomplete="new-password" value={form.password} onChange={(value) => change('password', value)} error={errors.password} hint="At least 8 characters" show={show} onToggle={() => set_show((value) => !value)} />
        )}
        <SelectField name="role" label="Role" value={form.role} options={role_options} onChange={(value) => change('role', value)} disabled={is_self} hint={is_self ? 'You Cannot Change Your Own Role' : undefined} />
        {editing ? <SelectField name="status" label="Status" value={form.status} options={status_options} onChange={(value) => change('status', value)} disabled={is_self} hint={is_self ? 'You Cannot Disable Your Own Account' : 'Disabled Accounts Cannot Log In'} /> : null}
      </div>
    </Modal>
  );
}
