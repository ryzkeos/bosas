import { useCallback, useState } from 'react';

export interface PetMatch {
  productId: string;
  productName: string;
  brand: string | null;
  categoryName: string;
  price: number;
  total: number;
  sizeLabel: string | null;
  available: number;
  enough: boolean;
  store: {
    id: string;
    name: string;
    street: string | null;
    phone: string | null;
    imageUrl: string | null;
    averageRating: number;
    reviewCount: number;
    isOpen: boolean;
    openLabel: string;
    coordinates: { lat: number; lng: number };
  };
  distanceM: number | null;
  durationS: number | null;
  routed: boolean;
}

export interface PetItemResult {
  name: string;
  quantity: number;
  total: number;
  matches: PetMatch[];
}

export interface PetSearchResponse {
  origin: { status: 'none' | 'routed' | 'no_map_data' | 'out_of_coverage' };
  mode: 'walk' | 'drive';
  optimize: 'distance' | 'time';
  items: PetItemResult[];
}

export interface ListItem {
  id: string;
  name: string;
  quantity: string;
}

export interface SeekerDetails {
  name: string;
  phone: string;
  address: string;
}

interface SeekerState {
  details: SeekerDetails;
  items: ListItem[];
  saved: boolean;
}

const STORAGE_KEY = 'paw_trail_seeker';

export const new_item = (name = ''): ListItem => ({ id: Math.random().toString(36).slice(2, 10), name, quantity: '1' });

const EMPTY: SeekerState = { details: { name: '', phone: '', address: '' }, items: [new_item()], saved: false };

function read_state(): SeekerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const value = JSON.parse(raw) as Partial<SeekerState>;
    const items = Array.isArray(value.items) && value.items.length > 0 ? value.items.filter(item => typeof item.id === 'string').slice(0, 10) : EMPTY.items;
    return {
      details: { ...EMPTY.details, ...(value.details ?? {}) },
      items: items.length > 0 ? items : EMPTY.items,
      saved: Boolean(value.saved),
    };
  } catch {
    return EMPTY;
  }
}

export function use_seeker() {
  const [state, set_state] = useState<SeekerState>(read_state);

  const persist = useCallback((next: SeekerState) => {
    set_state(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      return;
    }
  }, []);

  return {
    details: state.details,
    items: state.items,
    saved: state.saved,
    set_details: (details: SeekerDetails) => persist({ ...state, details, saved: false }),
    set_items: (items: ListItem[]) => persist({ ...state, items }),
    mark_saved: (details: SeekerDetails) => persist({ ...state, details, saved: true }),
  };
}

export function stock_label(match: PetMatch, quantity: number) {
  if (match.enough) return `${match.available} in stock`;
  return `Only ${match.available} of ${quantity} in stock`;
}
