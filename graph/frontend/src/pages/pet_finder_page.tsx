import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, PawPrint } from 'lucide-react';
import { OriginPanel } from '../components/stores/origin_panel';
import { StoreMap, type MapPin, type MapRoute } from '../components/stores/store_map';
import { ItemBlock, OverallSummary } from '../components/pet/item_results';
import { SeekerDetails } from '../components/pet/seeker_details';
import { RouteLegend, type LegendEntry } from '../components/pet/route_legend';
import { TrailTabs, type TrailTab } from '../components/pet/trail_tabs';
import { ShoppingList } from '../components/pet/shopping_list';
import { StoreCard } from '../components/stores/store_card';
import { Banner, EmptyState, Skeleton } from '../components/ui/feedback';
import { use_auth } from '../context/auth_context';
import { use_toast } from '../context/toast_context';
import { error_message, http, query_string } from '../lib/api';
import { use_seeker, type PetItemResult, type PetSearchResponse } from '../lib/pet';
import { item_color } from '../lib/item_colors';
import { use_document_title } from '../lib/hooks';
import { format_distance, format_duration } from '../lib/format';
import { use_origin } from '../lib/origin';
import type { Marker, Optimize, RouteResult, SearchResult, Store, TravelMode } from '../lib/types';

type Status = PetSearchResponse['origin']['status'];
type TabKey = 'details' | 'list' | 'compare';

const TAB_LABELS: Record<TabKey, string> = { details: 'Your Details', list: 'Shopping List', compare: 'Compare Sellers' };
const TAB_ORDER: TabKey[] = ['details', 'list', 'compare'];

export function PetFinderPage() {
  use_document_title('Find Pet Gear Near You');
  const { user } = use_auth();
  const toast = use_toast();
  const seeker = use_seeker();
  const { origin, locating, geo_error, from_map, from_gps, clear } = use_origin();
  const [mode, set_mode] = useState<TravelMode>('drive');
  const [optimize] = useState<Optimize>('distance');
  const [tab, set_tab] = useState<TabKey>('details');
  const scroller = useRef<HTMLDivElement>(null);
  const [results, set_results] = useState<Record<string, PetItemResult>>({});
  const [selected, set_selected] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState<Set<string>>(new Set());
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [status, set_status] = useState<Status>('none');
  const [route_map, set_route_map] = useState<Record<string, RouteResult | null>>({});
  const [sellers, set_sellers] = useState<Store[]>([]);
  const [seller_markers, set_seller_markers] = useState<Marker[]>([]);
  const [seller_total, set_seller_total] = useState(0);
  const [seller_pages, set_seller_pages] = useState(1);
  const [seller_page, set_seller_page] = useState(1);
  const [sellers_loading, set_sellers_loading] = useState(true);
  const [sellers_error, set_sellers_error] = useState<string | null>(null);
  const [reload, set_reload] = useState(0);
  const [highlight, set_highlight] = useState<string | null>(null);
  const route_cache = useRef(new Map<string, RouteResult | null>());
  const latest = useRef({ items: seeker.items, origin, mode, optimize, results });
  latest.current = { items: seeker.items, origin, mode, optimize, results };

  const find = useCallback(async (ids: string[], jump = true) => {
    const { items, origin: point, mode: travel, optimize: goal } = latest.current;
    const chosen = items.filter(item => ids.includes(item.id));
    const next_errors: Record<string, string> = {};
    for (const item of chosen) if (item.name.trim() === '') next_errors[item.id] = 'Enter an item';
    set_errors(current => {
      const kept = { ...current };
      for (const item of chosen) delete kept[item.id];
      return { ...kept, ...next_errors };
    });
    const valid = chosen.filter(item => !next_errors[item.id]);
    if (valid.length === 0) return;
    set_busy(current => new Set([...current, ...valid.map(item => item.id)]));
    try {
      const response = await http.post<PetSearchResponse>('/pet/search', {
        items: valid.map(item => ({ name: item.name.trim(), quantity: Math.max(1, Math.round(Number(item.quantity)) || 1) })),
        coordinates: point ? { lat: point.lat, lng: point.lng } : undefined,
        mode: travel,
        optimize: goal,
      });
      set_status(response.origin.status);
      set_results(current => {
        const merged = { ...current };
        valid.forEach((item, index) => {
          merged[item.id] = response.items[index];
        });
        return merged;
      });
      set_selected(current => {
        const merged = { ...current };
        valid.forEach((item, index) => {
          const matches = response.items[index].matches;
          const keep = merged[item.id];
          merged[item.id] = matches.some(match => match.store.id === keep) ? keep : (matches[0]?.store.id ?? '');
        });
        return merged;
      });
      if (jump) set_tab('compare');
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_busy(current => {
        const rest = new Set(current);
        for (const item of valid) rest.delete(item.id);
        return rest;
      });
    }
  }, [toast]);

  const origin_key = origin ? `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}` : 'none';
  const first_render = useRef(true);
  useEffect(() => {
    if (first_render.current) {
      first_render.current = false;
      return;
    }
    const ids = Object.keys(latest.current.results);
    if (ids.length > 0) void find(ids, false);
  }, [origin_key, mode, find]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [tab]);

  useEffect(() => {
    set_seller_page(1);
  }, [origin_key, mode]);

  useEffect(() => {
    const controller = new AbortController();
    set_sellers_loading(true);
    set_sellers_error(null);
    http
      .get<SearchResult>(`/stores${query_string({ page: seller_page, page_size: 8, lat: origin?.lat, lng: origin?.lng, mode, optimize })}`, controller.signal)
      .then(result => {
        set_sellers(current => (seller_page === 1 ? result.data : [...current, ...result.data]));
        set_seller_markers(result.markers);
        set_seller_total(result.total);
        set_seller_pages(result.pages);
        if (result.origin) set_status(current => (Object.keys(latest.current.results).length === 0 ? result.origin!.status : current));
      })
      .catch(err => {
        if (!controller.signal.aborted) set_sellers_error(error_message(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) set_sellers_loading(false);
      });
    return () => controller.abort();
  }, [origin_key, mode, optimize, seller_page, reload]);

  const rows = seeker.items.map((item, index) => {
    const result = results[item.id];
    const store_id = selected[item.id];
    const match = result?.matches.find(entry => entry.store.id === store_id) ?? null;
    return { item, index, result, match };
  });

  useEffect(() => {
    if (!origin || status !== 'routed') return;
    let active = true;
    for (const row of rows) {
      if (!row.match) continue;
      const key = `${row.match.store.id}|${origin_key}|${mode}|${optimize}`;
      if (route_cache.current.has(key)) continue;
      route_cache.current.set(key, null);
      http
        .get<RouteResult>(`/graph/route${query_string({ store_id: row.match.store.id, from_lat: origin.lat, from_lng: origin.lng, mode, optimize })}`)
        .then(route => route_cache.current.set(key, route))
        .catch(() => route_cache.current.set(key, null))
        .finally(() => active && set_route_map({ ...Object.fromEntries(route_cache.current) }));
    }
    return () => {
      active = false;
    };
  });

  const pins: MapPin[] = useMemo(
    () => rows.filter(row => row.match).map(row => ({
      id: row.item.id,
      lat: row.match!.store.coordinates.lat,
      lng: row.match!.store.coordinates.lng,
      name: `${row.index + 1}. ${row.match!.store.name}`,
      color: item_color(row.index),
      label: String(row.index + 1),
      active: true,
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [results, selected, seeker.items],
  );

  const routes: MapRoute[] = useMemo(() => {
    if (!origin) return [];
    return rows.filter(row => row.match).map(row => {
      const key = `${row.match!.store.id}|${origin_key}|${mode}|${optimize}`;
      const route = route_map[key];
      const target = row.match!.store.coordinates;
      if (route) return { id: row.item.id, color: item_color(row.index), geometry: route.geometry, start: route.start, end: route.end };
      const straight = [[origin.lat, origin.lng], [target.lat, target.lng]] as [number, number][];
      return { id: row.item.id, color: item_color(row.index), geometry: straight, start: { lat: origin.lat, lng: origin.lng, snapLat: origin.lat, snapLng: origin.lng }, end: { lat: target.lat, lng: target.lng, snapLat: target.lat, snapLng: target.lng }, straight: true };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, selected, route_map, origin_key, mode, seeker.items]);

  const searched = rows.filter(row => row.result || busy.has(row.item.id));
  const summary_rows = rows.filter(row => row.result).map(row => ({ name: row.item.name, match: row.match, quantity: row.result!.quantity }));

  const tabs: TrailTab[] = [
    { key: 'details', label: TAB_LABELS.details, done: seeker.saved && Boolean(origin) },
    { key: 'list', label: TAB_LABELS.list, done: seeker.items.some(item => item.name.trim() !== '') },
    { key: 'compare', label: TAB_LABELS.compare, done: summary_rows.length > 0 },
  ];
  const tab_index = TAB_ORDER.indexOf(tab);
  const previous = tab_index > 0 ? TAB_ORDER[tab_index - 1] : null;
  const next = tab_index < TAB_ORDER.length - 1 ? TAB_ORDER[tab_index + 1] : null;
  const map_caption = routes.length > 0 ? `${routes.length} ${routes.length === 1 ? 'Route' : 'Routes'} Shown` : origin ? 'Choose A Seller To See Its Route' : 'Set A Starting Point To See Routes';
  const legend: LegendEntry[] = rows
    .filter(row => row.match)
    .map(row => ({
      id: row.item.id,
      index: row.index,
      item: row.item.name,
      store: row.match!.store.name,
      trip: origin && row.match!.distanceM !== null ? `${format_distance(row.match!.distanceM)} · ${format_duration(row.match!.durationS)}` : null,
    }));

  const notes = (
    <>
      {geo_error && <Banner kind="warning">{geo_error}</Banner>}
      {origin && status === 'out_of_coverage' && <Banner kind="warning">Your location is outside the mapped area. Distances are estimated in a straight line.</Banner>}
      {origin && status === 'no_map_data' && <Banner kind="warning">Road data is unavailable. Distances are estimated in a straight line.</Banner>}
    </>
  );

  const seller_list = (
    <section className="trail-section" aria-label="All Sellers">
      <header className="trail-section-head">
        <span className="pet-card-icon" aria-hidden="true">
          <PawPrint size={20} />
        </span>
        <h2>{origin ? 'Sellers Near You' : 'All Sellers'}</h2>
        {seller_total > 0 && <span className="pet-card-count">{seller_total} Listed</span>}
      </header>
      <p className="trail-hint">Search your list to compare prices and distance, or browse every seller below.</p>
      {sellers_error && (
        <Banner
          kind="error"
          action={
            <button type="button" className="btn btn-outline btn-sm" onClick={() => set_reload(value => value + 1)}>
              Try Again
            </button>
          }
        >
          {sellers_error}
        </Banner>
      )}
      {sellers.length === 0 && sellers_loading ? (
        <>
          <Skeleton height="7rem" />
          <Skeleton height="7rem" />
        </>
      ) : sellers.length === 0 && sellers_error ? null : sellers.length === 0 ? (
        <EmptyState icon={<PawPrint size={28} />} title="No Sellers Yet" message="There are no sellers to show right now." />
      ) : (
        <>
          <div className="store-list">
            {sellers.map(store => (
              <StoreCard key={store.id} store={store} mode={mode} has_origin={Boolean(origin)} selected={highlight === store.id} on_select={set_highlight} />
            ))}
          </div>
          {seller_page < seller_pages && (
            <button type="button" className="btn btn-outline seller-more" disabled={sellers_loading} onClick={() => set_seller_page(value => value + 1)}>
              {sellers_loading ? 'Loading Sellers' : 'Show More Sellers'}
            </button>
          )}
        </>
      )}
    </section>
  );

  return (
    <div className="trail">
      <aside className="trail-side" aria-label="Pet Gear Planner">
        <header className="trail-head">
          <span className="trail-mark" aria-hidden="true">
            <PawPrint size={22} />
          </span>
          <div>
            <p className="trail-kicker">Road-Based Seller Search</p>
            <h1>Find Pet Gear Near You</h1>
          </div>
        </header>
        <TrailTabs tabs={tabs} active={tab} on_change={key => set_tab(key as TabKey)} />
        <div className="trail-scroll" ref={scroller} role="tabpanel" id="trail_panel" aria-labelledby={`trail_tab_${tab}`} aria-live="polite">
          {notes}
          {tab === 'details' && (
            <>
              <SeekerDetails
                details={seeker.details}
                saved={seeker.saved}
                origin={origin}
                signed_in={Boolean(user)}
                on_change={seeker.set_details}
                on_saved={seeker.mark_saved}
              />
              <OriginPanel
                compact
                origin={origin}
                locating={locating}
                on_locate={from_gps}
                on_pick={() => toast.info('Tap The Map To Set Your Starting Point')}
                on_clear={clear}
                mode={mode}
                on_mode={set_mode}
              />
            </>
          )}
          {tab === 'list' && <ShoppingList items={seeker.items} errors={errors} busy={busy} on_change={seeker.set_items} on_find={find} />}
          {tab === 'compare' &&
            (searched.length === 0 ? (
              seller_list
            ) : (
              <>
                <OverallSummary rows={summary_rows} />
                {searched.map(row => (
                  <ItemBlock
                    key={row.item.id}
                    index={row.index}
                    result={row.result}
                    loading={busy.has(row.item.id)}
                    selected_store={selected[row.item.id] ?? null}
                    has_origin={Boolean(origin)}
                    on_select={store_id => set_selected(current => ({ ...current, [row.item.id]: store_id }))}
                  />
                ))}
              </>
            ))}
        </div>
        <footer className="trail-nav">
          {previous && (
            <button type="button" className="btn btn-outline" onClick={() => set_tab(previous)}>
              <ChevronLeft size={18} aria-hidden="true" />
              Back
            </button>
          )}
          {next && (
            <button type="button" className="btn btn-primary" onClick={() => set_tab(next)}>
              Next: {TAB_LABELS[next]}
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          )}
        </footer>
      </aside>
      <section className="trail-stage" aria-label="Route Map">
        <StoreMap markers={seller_markers} selected_id={highlight} on_select={set_highlight} pins={pins} routes={routes} origin={origin} on_pick_origin={from_map} fit_key={`pet|${seller_markers.length}|${pins.length}`} label="Map Of Sellers And Routes" />
        <span className="trail-chip">{map_caption}</span>
        <RouteLegend entries={legend} />
      </section>
    </div>
  );
}
