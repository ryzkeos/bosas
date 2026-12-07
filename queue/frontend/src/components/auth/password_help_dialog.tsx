import { Button } from '../common/button';
import { Modal } from '../common/modal';
import './password_help_dialog.css';

interface PasswordHelpDialogProps {
  on_close: () => void;
}

export function PasswordHelpDialog({ on_close }: PasswordHelpDialogProps) {
  return (
    <Modal title="Password Help" on_close={on_close} close_on_backdrop footer={<Button onClick={on_close}>Close</Button>}>
      <ul className="plain_list password_help_list">
        <li>Use at least 8 characters.</li>
        <li>Add at least one letter.</li>
        <li>Add at least one number.</li>
        <li>Use up to 72 characters.</li>
      </ul>
    </Modal>
  );
}
