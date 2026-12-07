import { useMemo, useState } from 'react';
import { Button } from '../components/button';
import { TextField } from '../components/fields';
import { StatePanel } from '../components/state_panel';
import { RequestSongModal } from '../components/request_song_modal';
import { use_auth } from '../context/auth_context';
import { use_catalog } from '../context/catalog_context';
import { use_ui } from '../context/ui_context';
import { use_workspace } from '../context/workspace_context';
import { genre_label, genre_options } from '../lib/catalog';
import { plural } from '../lib/format';
import { use_router } from '../lib/router';
import type { Genre } from '../lib/types';

export function CatalogView() {
  const { user } = use_auth();
  const { set_title } = use_workspace();
  const { catalog } = use_catalog();
  const { navigate } = use_router();
  const { notify } = use_ui();
  const [requested, set_requested] = useState<string | null>(null);
  const [genre, set_genre] = useState<Genre | 'all'>('all');
  const [query, set_query] = useState('');

  const songs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return catalog.filter((song) => (genre === 'all' || song.genre === genre) && (needle === '' || `${song.title} ${song.artist}`.toLowerCase().includes(needle)));
  }, [catalog, genre, query]);

  const choose = (title: string) => {
    set_title(title);
    navigate('/');
  };

  return (
    <section className="panel" aria-labelledby="catalog_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h1 id="catalog_title" className="panel_title">
            Song Catalog
          </h1>
          <p className="panel_sub">{plural(songs.length, 'Song')} Available</p>
        </div>
      </header>

      <TextField name="catalog_search" label="Search By Title Or Artist" value={query} onChange={set_query} max_length={60} />

      <div className="genre_filter" role="group" aria-label="Filter By Genre">
        {[{ value: 'all' as const, label: 'All' }, ...genre_options].map((option) => (
          <button key={option.value} type="button" className={`genre_chip${genre === option.value ? ' is_selected' : ''}`} aria-pressed={genre === option.value} onClick={() => set_genre(option.value)}>
            {option.label}
          </button>
        ))}
      </div>

      {songs.length === 0 ? (
        <StatePanel kind="empty" title="No Songs Found" message="Try a different title, artist or genre." />
      ) : (
        <ul className="catalog_grid">
          {songs.map((song) => (
            <li key={song.key} className={`catalog_card genre_${song.genre}`}>
              <span className="catalog_card_genre">{genre_label(song.genre)}</span>
              <strong className="catalog_card_title" title={song.title}>
                {song.title}
              </strong>
              <span className="catalog_card_artist">{song.artist}</span>
              {user?.role === 'admin' ? (
                <Button icon="plus" onClick={() => choose(song.title)}>
                  Choose
                </Button>
              ) : (
                <Button icon="plus" onClick={() => set_requested(song.key)}>
                  Request
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {requested ? (
        <RequestSongModal
          initial_key={requested}
          onClose={() => set_requested(null)}
          onSent={() => {
            set_requested(null);
            notify('success', 'Request Sent. An Admin Will Review It.');
          }}
        />
      ) : null}
    </section>
  );
}
