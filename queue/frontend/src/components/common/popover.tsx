import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { format_text } from '../../shared/utils/format_text';
import './popover.css';

const FOCUSABLE = 'button:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
const EDGE_GAP = 8;

interface PopoverProps {
  anchor: HTMLElement | null;
  open: boolean;
  on_close: () => void;
  label: string;
  children: ReactNode;
}

export function Popover({ anchor, open, on_close, label, children }: PopoverProps) {
  const panel_ref = useRef<HTMLDivElement>(null);
  const [sheet, set_sheet] = useState(false);
  const [position, set_position] = useState<CSSProperties>({ opacity: 0 });

  useLayoutEffect(() => {
    if (!open || !anchor) return;
    const place = () => {
      const is_sheet = window.matchMedia('(max-width: 40rem)').matches;
      set_sheet(is_sheet);
      if (is_sheet) {
        set_position({});
        return;
      }
      const panel = panel_ref.current;
      const rect = anchor.getBoundingClientRect();
      const height = panel?.offsetHeight ?? 0;
      const width = panel?.offsetWidth ?? 0;
      const space_below = window.innerHeight - rect.bottom;
      const flip = space_below < height + EDGE_GAP && rect.top > space_below;
      const raw_top = flip ? rect.top - height - EDGE_GAP : rect.bottom + EDGE_GAP;
      const top = Math.max(EDGE_GAP, Math.min(raw_top, window.innerHeight - height - EDGE_GAP));
      const left = Math.max(EDGE_GAP, Math.min(rect.left, window.innerWidth - width - EDGE_GAP));
      set_position({ top, left });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, anchor]);

  useEffect(() => {
    if (!open) return;
    const panel = panel_ref.current;
    const target = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel;
    target?.focus();
    const on_press = (event: MouseEvent) => {
      const node = event.target as Node;
      if (panel?.contains(node) || anchor?.contains(node)) return;
      on_close();
    };
    document.addEventListener('mousedown', on_press);
    return () => {
      document.removeEventListener('mousedown', on_press);
      const active = document.activeElement;
      if (!active || active === document.body || panel?.contains(active)) anchor?.focus();
    };
  }, [open, anchor, on_close]);

  if (!open) return null;

  const handle_key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      on_close();
      return;
    }
    if (event.key !== 'Tab') return;
    const nodes = Array.from(panel_ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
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

  return createPortal(
    <>
      {sheet ? <div className="popover_backdrop" /> : null}
      <div
        ref={panel_ref}
        className={sheet ? 'popover_panel popover_sheet' : 'popover_panel'}
        style={position}
        role="dialog"
        aria-label={format_text(label)}
        tabIndex={-1}
        onKeyDown={handle_key}
      >
        {children}
      </div>
    </>,
    document.body,
  );
}
