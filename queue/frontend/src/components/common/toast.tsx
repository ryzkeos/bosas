import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { format_text } from '../../shared/utils/format_text';
import { Icon } from './icon';
import { IconButton } from './icon_button';
import './toast.css';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastApi {
  notify: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, set_items] = useState<ToastItem[]>([]);
  const next_id = useRef(1);

  const dismiss = useCallback((id: number) => {
    set_items((current) => current.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = next_id.current;
      next_id.current += 1;
      set_items((current) => [...current.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), tone === 'error' ? 6500 : 4500);
    },
    [dismiss],
  );

  const api = useMemo(() => ({ notify }), [notify]);
  const overlay = document.getElementById('overlay_root');

  return (
    <ToastContext.Provider value={api}>
      {children}
      {overlay
        ? createPortal(
            <div className="toast_region">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`toast toast_${item.tone}`}
                  role={item.tone === 'error' ? 'alert' : 'status'}
                >
                  <Icon name={item.tone === 'error' ? 'alert' : item.tone === 'info' ? 'info' : 'check_circle'} />
                  <span className="toast_message">{format_text(item.message)}</span>
                  <IconButton icon="close" label="Dismiss" onClick={() => dismiss(item.id)} />
                </div>
              ))}
            </div>,
            overlay,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function use_toast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error('use_toast needs ToastProvider');
  return context;
}
