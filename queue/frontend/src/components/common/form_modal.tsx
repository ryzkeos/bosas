import type { ReactNode } from 'react';
import { Button } from './button';
import { Modal } from './modal';

interface FormModalProps {
  title: string;
  form_id: string;
  submit_label: string;
  busy: boolean;
  on_close: () => void;
  children: ReactNode;
}

export function FormModal({ title, form_id, submit_label, busy, on_close, children }: FormModalProps) {
  return (
    <Modal
      title={title}
      on_close={busy ? () => undefined : on_close}
      footer={
        <>
          <Button onClick={on_close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form={form_id} variant="primary" loading={busy}>
            {submit_label}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
