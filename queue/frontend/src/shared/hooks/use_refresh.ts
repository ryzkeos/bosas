import { useEffect, useRef } from 'react';

export function use_refresh(refresh: () => void, interval_ms: number): void {
  const ref = useRef(refresh);
  ref.current = refresh;
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) ref.current();
    }, interval_ms);
    return () => window.clearInterval(id);
  }, [interval_ms]);
}
