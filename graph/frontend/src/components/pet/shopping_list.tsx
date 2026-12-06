import { Minus, Plus, Search, ShoppingBasket, Trash2 } from 'lucide-react';
import { Spinner } from '../ui/feedback';
import { TextField } from '../ui/field';
import { new_item, type ListItem } from '../../lib/pet';
import { item_color } from '../../lib/item_colors';

export const ITEM_SUGGESTIONS = ['Dog Collar', 'Cat Bed', 'Chew Toy', 'Pet Bowl', 'Leash', 'Pet Carrier', 'Cat Toy', 'Pet Shampoo', 'Aquarium Filter', 'Bird Cage', 'Dog Raincoat', 'Pet Blanket'];
const QUICK_ADD = ['Dog Collar', 'Cat Bed', 'Chew Toy', 'Pet Bowl', 'Leash', 'Pet Carrier'];
const MAX_ITEMS = 10;

interface ShoppingListProps {
  items: ListItem[];
  errors: Record<string, string>;
  busy: Set<string>;
  on_change: (items: ListItem[]) => void;
  on_find: (ids: string[]) => void;
}

function QuantityStepper({ value, label, on_change }: { value: string; label: string; on_change: (value: string) => void }) {
  const current = Math.max(1, Math.round(Number(value)) || 1);
  const set = (next: number) => on_change(String(Math.min(1000, Math.max(1, next))));
  return (
    <div className="stepper" role="group" aria-label={`${label} quantity`}>
      <button type="button" className="stepper-btn" aria-label={`Decrease ${label} quantity`} disabled={current <= 1} onClick={() => set(current - 1)}>
        <Minus size={16} aria-hidden="true" />
      </button>
      <input
        className="stepper-input"
        type="number"
        inputMode="numeric"
        min="1"
        max="1000"
        step="1"
        aria-label={`${label} quantity`}
        value={value}
        onChange={event => on_change(event.target.value)}
        onBlur={() => set(current)}
      />
      <button type="button" className="stepper-btn" aria-label={`Increase ${label} quantity`} disabled={current >= 1000} onClick={() => set(current + 1)}>
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ShoppingList({ items, errors, busy, on_change, on_find }: ShoppingListProps) {
  const update = (id: string, patch: Partial<ListItem>) => on_change(items.map(item => (item.id === id ? { ...item, ...patch } : item)));
  const remove = (id: string) => on_change(items.length > 1 ? items.filter(item => item.id !== id) : [new_item()]);
  const any_busy = busy.size > 0;
  const full = items.length >= MAX_ITEMS;

  const quick_add = (name: string) => {
    const empty = items.find(item => item.name.trim() === '');
    if (empty) return update(empty.id, { name });
    if (!full) on_change([...items, new_item(name)]);
  };

  return (
    <section className="pet-card" aria-labelledby="list_title">
      <header className="pet-card-head">
        <span className="pet-card-icon" aria-hidden="true">
          <ShoppingBasket size={20} />
        </span>
        <div className="pet-card-title">
          <span className="pet-eyebrow">Step 2</span>
          <h2 id="list_title">Shopping list</h2>
        </div>
        <span className="pet-card-count">
          {items.length} of {MAX_ITEMS} items
        </span>
      </header>
      <div>
      <p className="pet-hint" id="common_items">Tap to add a common item</p>
      <div className="quick-add" role="group" aria-labelledby="common_items">
        {QUICK_ADD.map(name => (
          <button key={name} type="button" className="chip" disabled={full && !items.some(item => item.name.trim() === '')} onClick={() => quick_add(name)}>
            <Plus size={14} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      </div>
      <datalist id="item_suggestions">
        {ITEM_SUGGESTIONS.map(name => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <ol className="list-rows">
        {items.map((item, index) => {
          const label = item.name.trim() || `Item ${index + 1}`;
          return (
            <li key={item.id} className="list-row" style={{ ['--item-color' as string]: item_color(index) }}>
              <span className="list-index" aria-hidden="true">
                {index + 1}
              </span>
              <TextField
                label="Item name"
                list="item_suggestions"
                value={item.name}
                onChange={event => update(item.id, { name: event.target.value })}
                error={errors[item.id]}
                maxLength={80}
                wrapper_class="list-name"
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    on_find([item.id]);
                  }
                }}
              />
              <button type="button" className="icon-btn list-remove" aria-label={`Remove ${label}`} onClick={() => remove(item.id)}>
                <Trash2 size={18} aria-hidden="true" />
              </button>
              <div className="list-controls">
                <QuantityStepper value={item.quantity} label={label} on_change={value => update(item.id, { quantity: value })} />
                <button type="button" className="btn btn-route list-find" disabled={busy.has(item.id)} onClick={() => on_find([item.id])} aria-label={`Find ${label}`}>
                  {busy.has(item.id) ? <Spinner label="Searching" /> : <Search size={18} aria-hidden="true" />}
                  {busy.has(item.id) ? 'Searching' : 'Find'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="pet-card-actions">
        <button type="button" className="btn btn-outline" disabled={full} onClick={() => on_change([...items, new_item()])}>
          <Plus size={18} aria-hidden="true" />
          Add item
        </button>
        <button type="button" className="btn btn-primary" disabled={any_busy} onClick={() => on_find(items.map(item => item.id))}>
          {any_busy ? <Spinner label="Searching" /> : <Search size={18} aria-hidden="true" />}
          {any_busy ? 'Searching' : 'Find all items'}
        </button>
      </div>
    </section>
  );
}
