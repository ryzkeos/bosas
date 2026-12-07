import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { to_catalog_song, type CatalogSong } from '../lib/catalog';

interface CatalogValue {
  catalog: CatalogSong[];
  ready: boolean;
  find_in_catalog: (title: string) => CatalogSong | undefined;
  reload: () => Promise<void>;
}

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, set_catalog] = useState<CatalogSong[]>([]);
  const [ready, set_ready] = useState(false);

  const reload = useCallback(async () => {
    try {
      set_catalog((await api.catalog()).songs.map(to_catalog_song));
    } catch {
      set_catalog((current) => current);
    } finally {
      set_ready(true);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const find_in_catalog = useCallback((title: string) => catalog.find((song) => song.title.toLowerCase() === title.trim().toLowerCase()), [catalog]);
  const value = useMemo(() => ({ catalog, ready, find_in_catalog, reload }), [catalog, ready, find_in_catalog, reload]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function use_catalog(): CatalogValue {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('use_catalog needs a CatalogProvider');
  return value;
}
