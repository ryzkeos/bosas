import { useEffect, useState } from 'react';

export function use_debounced<T>(value: T, delay = 300): T {
  const [debounced, set_debounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => set_debounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
