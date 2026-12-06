import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPinned, Phone, Store as StoreIcon } from 'lucide-react';
import { EmptyState, Skeleton } from '../ui/feedback';
import { stock_label, type PetItemResult, type PetMatch } from '../../lib/pet';
import { format_distance, format_duration, format_price } from '../../lib/format';
import { item_color } from '../../lib/item_colors';

interface ItemBlockProps {
  index: number;
  result: PetItemResult | undefined;
  loading: boolean;
  selected_store: string | null;
  has_origin: boolean;
  on_select: (store_id: string) => void;
}

const COLLAPSED = 3;

function MatchOption({ match, quantity, active, top, has_origin, on_select }: { match: PetMatch; quantity: number; active: boolean; top: boolean; has_origin: boolean; on_select: () => void }) {
  return (
    <li>
      <div className={`match-option${active ? ' match-option-active' : ''}`}>
        <button type="button" className="match-main" aria-pressed={active} onClick={on_select}>
          <span className="match-store">
            <span className="match-store-name">{match.store.name}</span>
            <span className={`badge ${match.store.isOpen ? 'badge-success' : ''}`}>{match.store.isOpen ? 'Open' : 'Closed'}</span>
            {top && <span className="badge badge-route">Top match</span>}
          </span>
          <span className="match-product">
            {[match.productName, match.brand, match.sizeLabel].filter(Boolean).join(' · ')}
          </span>
          <span className="match-price">{format_price(match.total)}</span>
          <span className={match.enough ? 'match-stock' : 'match-stock match-stock-low'}>
            {quantity > 1 ? `${format_price(match.price)} each · ` : ''}
            {stock_label(match, quantity)}
          </span>
          {has_origin && match.distanceM !== null && (
            <span className="match-trip">
              <MapPinned size={14} aria-hidden="true" />
              {format_distance(match.distanceM)}
              <Clock size={14} aria-hidden="true" />
              {format_duration(match.durationS)}
              {!match.routed && <span className="match-muted">Estimated</span>}
            </span>
          )}
        </button>
        <div className="match-links">
          {match.store.phone && (
            <a className="btn btn-ghost btn-sm" href={`tel:${match.store.phone}`} aria-label={`Call ${match.store.name}`}>
              <Phone size={16} aria-hidden="true" />
              Call
            </a>
          )}
          <Link className="btn btn-ghost btn-sm" to={`/store/${match.store.id}`}>
            View store
          </Link>
        </div>
      </div>
    </li>
  );
}

export function ItemBlock({ index, result, loading, selected_store, has_origin, on_select }: ItemBlockProps) {
  const [expanded, set_expanded] = useState(false);
  if (!result && !loading) return null;
  const style = { ['--item-color' as string]: item_color(index) };

  return (
    <section className="item-block" style={style} aria-busy={loading}>
      <header className="item-head">
        <span className="list-index" aria-hidden="true">
          {index + 1}
        </span>
        <h3>{result?.name ?? 'Searching'}</h3>
        {result && <span className="item-qty">Quantity {result.quantity}</span>}
        {result && <span className="item-count">{result.total === 1 ? '1 seller' : `${result.total} sellers`}</span>}
      </header>
      {loading && !result ? (
        <div className="item-loading">
          <Skeleton height="4.5rem" />
          <Skeleton height="4.5rem" />
        </div>
      ) : result && result.matches.length === 0 ? (
        <EmptyState icon={<StoreIcon size={28} />} title="No sellers found" message={`No seller has ${result.name} in stock.`} />
      ) : result ? (
        <>
          <ul className="match-options">
            {result.matches.slice(0, expanded ? result.matches.length : COLLAPSED).map((match, position) => (
              <MatchOption key={match.store.id} match={match} quantity={result.quantity} active={selected_store === match.store.id} top={position === 0} has_origin={has_origin} on_select={() => on_select(match.store.id)} />
            ))}
          </ul>
          {result.matches.length > COLLAPSED && (
            <button type="button" className="btn btn-ghost btn-sm item-more" onClick={() => set_expanded(value => !value)}>
              {expanded ? 'Show fewer' : `Show ${result.matches.length - COLLAPSED} more`}
            </button>
          )}
        </>
      ) : null}
    </section>
  );
}

interface OverallSummaryProps {
  rows: { name: string; match: PetMatch | null; quantity: number }[];
}

export function OverallSummary({ rows }: OverallSummaryProps) {
  const found = rows.filter(row => row.match);
  if (rows.length === 0) return null;
  const sellers = new Set(found.map(row => row.match!.store.id)).size;
  const cost = found.reduce((sum, row) => sum + row.match!.total, 0);
  const distance = found.reduce((sum, row) => sum + (row.match!.distanceM ?? 0), 0);
  const has_distance = found.some(row => row.match!.distanceM !== null);
  return (
    <section className="pet-card pet-overall" aria-label="Summary">
      <header className="pet-card-head">
        <div className="pet-card-title">
          <span className="pet-eyebrow">Step 3</span>
          <h2>Compare sellers</h2>
        </div>
      </header>
      <dl className="overall-stats" style={{ ['--cols' as string]: has_distance ? 4 : 3 }}>
        <div>
          <dt>Items found</dt>
          <dd>
            {found.length} of {rows.length}
          </dd>
        </div>
        <div>
          <dt>Sellers</dt>
          <dd>{sellers}</dd>
        </div>
        <div>
          <dt>Total cost</dt>
          <dd>{format_price(cost)}</dd>
        </div>
        {has_distance && (
          <div>
            <dt>Total distance</dt>
            <dd>{format_distance(distance)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
