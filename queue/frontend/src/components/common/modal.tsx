import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { format_text } from '../../shared/utils/format_text';
import { IconButton } from './icon_button';
import { Row } from './row';
import './modal.css';

let open_dialogs = 0;

function lock_page(): void {
  open_dialogs += 1;
  document.getElementById('app_root')?.setAttribute('inert', '');
}

function unlock_page(): void {
  open_dialogs = Math.max(0, open_dialogs - 1);
  if (open_dialogs === 0) document.getElementById('app_root')?.removeAttribute('inert');
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  title: string;
  on_close: () => void;
  children: ReactNode;
  footer?: ReactNode;
  close_on_backdrop?: boolean;
}

export function Modal({ title, on_close, children, footer, close_on_backdrop = false }: ModalProps) {
  const title_id = useId();
  const panel_ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    lock_page();
    const panel = panel_ref.current;
    const first =
      panel?.querySelector<HTMLElement>('.modal_body input, .modal_body select, .modal_body textarea') ??
      panel?.querySelector<HTMLElement>('.modal_footer button:not([disabled])') ??
      panel;
    first?.focus();
    return () => {
      unlock_page();
      if (trigger && document.contains(trigger)) trigger.focus();
    };
  }, []);

  const handle_key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      if (event.defaultPrevented) return;
      event.stopPropagation();
      on_close();
      return;
    }
    if (event.key !== 'Tab') return;
    event.stopPropagation();
    const panel = panel_ref.current;
    if (!panel) return;
    const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const overlay = document.getElementById('overlay_root');
  if (!overlay) return null;

  return createPortal(
    <div
      className="modal_backdrop"
      onKeyDown={handle_key}
      onMouseDown={(event) => {
        if (close_on_backdrop && event.target === event.currentTarget) on_close();
      }}
    >
      <div className="modal_panel" role="dialog" aria-modal="true" aria-labelledby={title_id} ref={panel_ref} tabIndex={-1}>
        <div className="modal_header">
          <h2 className="modal_title" id={title_id}>
            {format_text(title)}
          </h2>
          <IconButton icon="close" label="Close" onClick={on_close} />
        </div>
        <div className="modal_body">{children}</div>
        {footer ? <div className="modal_footer">
            <Row justify="between">{footer}</Row>
          </div> : null}
      </div>
    </div>,
    overlay,
  );
}
