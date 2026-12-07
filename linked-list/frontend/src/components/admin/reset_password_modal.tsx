import { useState } from 'react';
import { api, error_message } from '../../lib/api';
import type { User } from '../../lib/types';
import { Button } from '../button';
import { PasswordField } from '../fields';
import { Modal } from '../modal';

export function ResetPasswordModal({ account, onClose, onDone }: { account: User; onClose: () => void; onDone: () => void }) {
  const [password, set_password] = useState('');
  const [error, set_error] = useState('');
  const [show, set_show] = useState(false);
  const [busy, set_busy] = useState(false);

  const submit = async () => {
    if (password.length < 8) {
      set_error('Use At Least 8 Characters');
      return;
    }
    set_busy(true);
    try {
      await api.reset_password(account.id, password);
      onDone();
    } catch (failure) {
      set_error(error_message(failure));
      set_busy(false);
    }
  };

  return (
    <Modal
      title="Reset Password"
      size="small"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" icon="key" onClick={() => void submit()} loading={busy} loading_label="Saving...">
            Reset
          </Button>
        </>
      }
    >
      <div className="form_grid">
        <p className="modal_text">Set a new password for {account.name}. Share it with them in person.</p>
        <PasswordField name="new_password" label="New Password" autocomplete="new-password" value={password} onChange={(value) => { set_password(value); set_error(''); }} error={error} hint="At least 8 characters" show={show} onToggle={() => set_show((value) => !value)} />
      </div>
    </Modal>
  );
}
