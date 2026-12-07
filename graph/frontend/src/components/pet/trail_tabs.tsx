import { Check } from 'lucide-react';

export interface TrailTab {
  key: string;
  label: string;
  done: boolean;
}

interface TrailTabsProps {
  tabs: TrailTab[];
  active: string;
  on_change: (key: string) => void;
}

export function TrailTabs({ tabs, active, on_change }: TrailTabsProps) {
  const move = (index: number, step: number) => {
    const next = tabs[(index + step + tabs.length) % tabs.length];
    on_change(next.key);
    window.requestAnimationFrame(() => document.getElementById(`trail_tab_${next.key}`)?.focus());
  };

  return (
    <div className="trail-tabs" role="tablist" aria-label="Planning Steps">
      {tabs.map((tab, index) => {
        const selected = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`trail_tab_${tab.key}`}
            className="trail-tab"
            aria-selected={selected}
            aria-controls="trail_panel"
            tabIndex={selected ? 0 : -1}
            data-done={tab.done}
            onClick={() => on_change(tab.key)}
            onKeyDown={event => {
              if (event.key === 'ArrowRight') move(index, 1);
              else if (event.key === 'ArrowLeft') move(index, -1);
              else return;
              event.preventDefault();
            }}
          >
            <span className="trail-tab-node" aria-hidden="true">
              {tab.done && !selected ? <Check size={14} strokeWidth={3} /> : index + 1}
            </span>
            <span className="trail-tab-label">{tab.label}</span>
            {tab.done && <span className="visually-hidden"> (Done)</span>}
          </button>
        );
      })}
    </div>
  );
}
