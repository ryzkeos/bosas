import { useRef, type KeyboardEvent } from 'react';
import { Icon, type IconName } from './icons';

interface Tab<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  badge?: number;
}

interface SegmentedTabsProps<T extends string> {
  id: string;
  label: string;
  value: T;
  tabs: Tab<T>[];
  onChange: (value: T) => void;
}

export function SegmentedTabs<T extends string>({ id, label, value, tabs, onChange }: SegmentedTabsProps<T>) {
  const root = useRef<HTMLDivElement>(null);

  const on_key = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.value === value);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    const target = tabs[next]!;
    onChange(target.value);
    root.current?.querySelector<HTMLElement>(`[data-tab="${target.value}"]`)?.focus();
  };

  return (
    <div ref={root} className="segmented" role="tablist" aria-label={label} onKeyDown={on_key}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          id={`${id}_${tab.value}`}
          data-tab={tab.value}
          type="button"
          role="tab"
          className={`segment${tab.value === value ? ' is_active' : ''}`}
          aria-selected={tab.value === value}
          aria-controls={`${id}_panel`}
          tabIndex={tab.value === value ? 0 : -1}
          onClick={() => onChange(tab.value)}
        >
          {tab.icon ? <Icon name={tab.icon} size={18} /> : null}
          <span>{tab.label}</span>
          {tab.badge ? <span className="segment_badge" aria-label={`${tab.badge} pending`}>{tab.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}
