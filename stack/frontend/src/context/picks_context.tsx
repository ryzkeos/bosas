import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { load_picks, store_picks, type Picks } from '../lib/saved_summaries';

interface PicksValue {
  picks: Picks;
  count: number;
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  set_qty: (id: string, qty: number) => void;
  replace: (picks: Picks) => void;
  clear: () => void;
}

const PicksContext = createContext<PicksValue | null>(null);

export function PicksProvider({ children }: { children: ReactNode }) {
  const [picks, set_picks] = useState<Picks>(() => load_picks());

  const value = useMemo<PicksValue>(() => {
    const update = (next: Picks) => {
      set_picks(next);
      store_picks(next);
    };
    return {
      picks,
      count: Object.keys(picks).length,
      has: (id) => id in picks,
      toggle: (id) => {
        const next = { ...picks };
        if (id in next) delete next[id];
        else next[id] = 1;
        update(next);
      },
      set_qty: (id, qty) => update({ ...picks, [id]: Math.min(999, Math.max(1, Math.round(qty) || 1)) }),
      replace: (next) => update({ ...next }),
      clear: () => update({}),
    };
  }, [picks]);

  return <PicksContext.Provider value={value}>{children}</PicksContext.Provider>;
}

export function use_picks(): PicksValue {
  const value = useContext(PicksContext);
  if (!value) throw new Error('use_picks must be used inside PicksProvider');
  return value;
}
