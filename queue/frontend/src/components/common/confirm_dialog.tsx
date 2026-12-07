import { format_text } from '../../shared/utils/format_text';
import { Button } from './button';
import { Modal } from './modal';
import './confirm_dialog.css';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirm_label: string;
  loading?: boolean;
  on_confirm: () => void;
  on_cancel: () => void;
}

export function ConfirmDialog({ title, message, confirm_label, loading, on_confirm, on_cancel }: ConfirmDialogProps) {
  return (
    <Modal
      title={title}
      on_close={loading ? () => undefined : on_cancel}
      close_on_backdrop
      footer={
        <>
          <Button onClick={on_cancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant="danger" loading={loading} onClick={on_confirm}>
            {confirm_label}
          </Button>
        </>
      }
    >
      <p className="confirm_dialog_message">{format_text(message)}</p>
    </Modal>
  );
}
