import { useState } from 'react';
import { use_catalog } from '../context/catalog_context';
import { use_workspace } from '../context/workspace_context';
import { genre_options } from '../lib/catalog';
import type { Genre } from '../lib/types';

export function CatalogSidebar() {
  const { title, set_title } = use_workspace();
  const { catalog } = use_catalog();
  const [genre, set_genre] = useState<Genre | 'all'>('all');
  const songs = catalog.filter((song) => genre === 'all' || song.genre === genre);
  const artists = [...new Set(songs.map((song) => song.artist))];

  return (
    <aside className="sidebar" aria-label="Song Catalog">
      <h2 className="sidebar_title">Song Catalog</h2>
      <div className="genre_filter" role="group" aria-label="Filter By Genre">
        {[{ value: 'all' as const, label: 'All' }, ...genre_options].map((option) => (
          <button key={option.value} type="button" className={`genre_chip${genre === option.value ? ' is_selected' : ''}`} aria-pressed={genre === option.value} onClick={() => set_genre(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
      <div className="catalog">
        {artists.map((artist) => (
          <section key={artist} className="catalog_group" aria-label={artist}>
            <h3 className="catalog_artist">{artist}</h3>
            {songs
              .filter((song) => song.artist === artist)
              .map((song) => (
                <button
                  key={song.key}
                  type="button"
                  draggable
                  className={`catalog_song genre_${song.genre}${title.trim().toLowerCase() === song.title.toLowerCase() ? ' is_selected' : ''}`}
                  aria-pressed={title.trim().toLowerCase() === song.title.toLowerCase()}
                  onClick={() => set_title(song.title)}
                  onDragStart={(event) => {
                    event.dataTransfer.setData('text/plain', song.key);
                    event.dataTransfer.effectAllowed = 'copy';
                    set_title(song.title);
                  }}
                >
                  <span className="node_dot" aria-hidden="true" />
                  <span className="catalog_title">{song.title}</span>
                </button>
              ))}
          </section>
        ))}
      </div>
    </aside>
  );
}
