import { useState } from 'react';
import { use_catalog } from '../../context/catalog_context';
import { use_ui } from '../../context/ui_context';
import { api, error_message } from '../../lib/api';
import { genre_label, type CatalogSong } from '../../lib/catalog';
import { plural } from '../../lib/format';
import { Button, IconButton } from '../button';
import { StatePanel } from '../state_panel';
import { SongModal } from './song_modal';

export function SongsPanel() {
  const { notify, confirm } = use_ui();
  const { catalog, reload } = use_catalog();
  const [adding, set_adding] = useState(false);
  const [busy, set_busy] = useState<number | null>(null);

  const remove = async (song: CatalogSong) => {
    const approved = await confirm({ title: 'Delete Song', message: `"${song.title}" will be removed from the catalog. Songs already in the queue stay.`, confirm_label: 'Delete', danger: true });
    if (!approved) return;
    set_busy(song.id);
    try {
      await api.delete_catalog_song(song.id);
      notify('success', 'Song Deleted');
    } catch (error) {
      notify('error', error_message(error));
    } finally {
      await reload();
      set_busy(null);
    }
  };

  return (
    <section className="panel" aria-labelledby="songs_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h2 id="songs_title" className="section_title">
            Songs
          </h2>
          <p className="panel_sub">{plural(catalog.length, 'Song')} In The Catalog</p>
        </div>
        <Button variant="primary" icon="plus" onClick={() => set_adding(true)}>
          Add Song
        </Button>
      </header>
      {catalog.length === 0 ? (
        <StatePanel kind="empty" title="No Songs Yet" message="Add a song and it shows up in the catalog and in song requests." />
      ) : (
        <div className="table_wrap">
          <table className="data_table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Artist</th>
                <th>Genre</th>
                <th className="align_center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {catalog.map((song) => (
                <tr key={song.id}>
                  <td className="cell_truncate" title={song.title}>
                    {song.title}
                  </td>
                  <td className="cell_truncate" title={song.artist}>
                    {song.artist}
                  </td>
                  <td className="nowrap">{genre_label(song.genre)}</td>
                  <td className="align_center">
                    <span className="row_actions">
                      <IconButton icon="trash" label={`Delete ${song.title}`} disabled={busy !== null} onClick={() => void remove(song)} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding ? (
        <SongModal
          onClose={() => set_adding(false)}
          onSaved={(message) => {
            set_adding(false);
            notify('success', message);
            void reload();
          }}
        />
      ) : null}
    </section>
  );
}
