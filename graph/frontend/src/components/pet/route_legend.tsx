import { item_color } from '../../lib/item_colors';

export interface LegendEntry {
  id: string;
  index: number;
  item: string;
  store: string;
  trip: string | null;
}

export function RouteLegend({ entries }: { entries: LegendEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <section className="trail-legend" aria-label="Route Legend">
      <h2>Your Trail</h2>
      <ol>
        {entries.map(entry => (
          <li key={entry.id} style={{ ['--item-color' as string]: item_color(entry.index) }}>
            <span className="trail-legend-pin" aria-hidden="true">
              {entry.index + 1}
            </span>
            <span className="trail-legend-text">
              <strong>{entry.item}</strong>
              <span>{[entry.store, entry.trip].filter(Boolean).join(' · ')}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
