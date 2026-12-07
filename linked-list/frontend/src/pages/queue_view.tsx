import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/button';
import { Icon } from '../components/icons';
import { SelectField, TextField } from '../components/fields';
import { NodeChain } from '../components/node_chain';
import { RequestSongModal } from '../components/request_song_modal';
import { NowPlaying } from '../components/now_playing';
import { ChainSkeleton, Skeleton, StatePanel } from '../components/state_panel';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_workspace } from '../context/workspace_context';
import { api, error_message } from '../lib/api';
import { catalog, find_in_catalog, genre_options, type CatalogSong } from '../lib/catalog';
import { plural } from '../lib/format';
import type { Genre, MutationPayload, Placement, Song } from '../lib/types';

const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function QueueView() {
  const { queue, reload, apply, title, set_title } = use_workspace();
  const { notify } = use_ui();
  const { user } = use_auth();
  const can_manage = user?.role === 'admin';
  const [singer, set_singer] = useState('');
  const [artist, set_artist] = useState('');
  const [genre, set_genre] = useState<Genre>('pop');
  const [errors, set_errors] = useState<{ title?: string; singer?: string; artist?: string }>({});
  const [busy, set_busy] = useState<string | null>(null);
  const [selected_id, set_selected_id] = useState<number | null>(null);
  const [flash_id, set_flash_id] = useState<number | null>(null);
  const [visiting_id, set_visiting_id] = useState<number | null>(null);
  const [status, set_status] = useState('');
  const [over, set_over] = useState(false);
  const [requesting, set_requesting] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (flash_id === null) return;
    const timer = window.setTimeout(() => set_flash_id(null), 1200);
    return () => window.clearTimeout(timer);
  }, [flash_id]);

  if (queue.status === 'loading') {
    return (
      <section className="panel" aria-busy="true">
        <Skeleton height="2.2rem" width="40%" />
        <Skeleton height="3.2rem" />
        <ChainSkeleton />
      </section>
    );
  }

  if (queue.status === 'error') {
    return (
      <section className="panel">
        <StatePanel kind="error" title="Could Not Load The Queue" message={queue.message} action={<Button variant="primary" onClick={() => void reload()}>Try Again</Button>} />
      </section>
    );
  }

  const songs = queue.data.songs;
  const head = songs[0];

  const run = async (key: string, action: () => Promise<MutationPayload>, done: (result: MutationPayload) => string) => {
    set_busy(key);
    try {
      const result = await action();
      apply(result);
      set_flash_id(result.focus_id);
      const message = done(result);
      set_status(message);
      notify(result.found === false ? 'info' : 'success', message);
    } catch (error) {
      notify('error', error_message(error));
    } finally {
      set_busy(null);
    }
  };

  const reserve = (play_next: boolean, dropped?: CatalogSong) => {
    const typed = title.trim();
    const listed = dropped ?? find_in_catalog(title);
    const chosen: { title: string; artist: string; genre: Genre } | undefined = listed ?? (typed && artist.trim() ? { title: typed, artist: artist.trim(), genre } : undefined);
    const next = {
      title: typed || dropped ? undefined : 'Enter A Song Title',
      artist: listed || !typed || artist.trim() ? undefined : 'Enter The Artist Name',
      singer: singer.trim() ? undefined : 'Enter The Singer Name',
    };
    set_errors(next);
    if (dropped) set_title(dropped.title);
    if (!chosen || next.singer) return;
    const placement: Placement = play_next && head ? { kind: 'after', song_id: head.id } : { kind: 'tail' };
    void run(
      play_next ? 'priority' : 'reserve',
      () => api.reserve({ title: chosen.title, artist: chosen.artist, genre: chosen.genre, singer: singer.trim() }, placement),
      () => (placement.kind === 'after' ? `"${chosen.title}" Will Play Next` : `"${chosen.title}" Reserved At The End`),
    );
    set_title('');
    set_artist('');
  };

  const need_title = (): string | null => {
    if (title.trim()) return title.trim();
    set_errors({ title: 'Enter A Song Title' });
    return null;
  };

  const search = () => {
    const wanted = need_title();
    if (!wanted) return;
    set_errors({});
    void run(
      'search',
      () => api.search(wanted),
      (result) => {
        if (!result.found) return `"${wanted}" Is Not In The Queue`;
        const found = result.songs.find((song) => song.id === result.focus_id)!;
        set_selected_id(found.id);
        return `Found "${found.title}" At Position ${found.position + 1}`;
      },
    );
  };

  const cancel = () => {
    const wanted = need_title();
    if (!wanted) return;
    set_errors({});
    void run(
      'cancel',
      () => api.cancel(wanted),
      (result) => {
        if (!result.found) return `"${wanted}" Is Not In The Queue`;
        set_selected_id(null);
        set_title('');
        return `Cancelled "${wanted}"`;
      },
    );
  };

  const finish = () => {
    const playing = head?.title;
    const upcoming = songs[1]?.title;
    void run('finish', () => api.finish(), () => (!playing ? 'The Queue Is Empty' : upcoming ? `Finished "${playing}". Up Next: "${upcoming}"` : `Finished "${playing}". The Queue Is Now Empty`));
  };

  const traverse = async () => {
    if (songs.length === 0) {
      set_status('The Queue Is Empty');
      return;
    }
    set_busy('traverse');
    for (const [index, song] of songs.entries()) {
      if (!alive.current) return;
      set_visiting_id(song.id);
      set_status(`Now Visiting Song ${index + 1} Of ${songs.length}: "${song.title}"`);
      await pause(750);
    }
    if (!alive.current) return;
    set_visiting_id(null);
    set_status(`Finished Walking Through ${plural(songs.length, 'Song')}`);
    set_busy(null);
  };

  const select = (song: Song) => {
    set_selected_id(song.id);
    set_title(song.title);
    set_errors({});
  };

  const drop_song = (key: string, play_next: boolean) => {
    set_over(false);
    const song = catalog.find((item) => item.key === key);
    if (song) reserve(play_next, song);
  };

  const working = busy !== null;
  const custom_song = title.trim() !== '' && !find_in_catalog(title);

  return (
    <section className="panel" aria-labelledby="queue_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h1 id="queue_title" className="panel_title">
            {queue.data.queue.title}
          </h1>
          <p className="panel_sub">{plural(songs.length, 'Song')} In The Queue</p>
        </div>
      </header>

      <NowPlaying song={head} next={songs[1]} can_manage={can_manage} busy={busy === 'finish'} loading={working} onFinish={finish} />

      {can_manage ? (
        <>
          <div className="song_form">
            <TextField name="title" label="Song Title" value={title} onChange={(value) => { set_title(value); set_errors((current) => ({ ...current, title: undefined })); }} error={errors.title} max_length={80} />
            <TextField name="singer" label="Singer" value={singer} onChange={(value) => { set_singer(value); set_errors((current) => ({ ...current, singer: undefined })); }} error={errors.singer} max_length={40} />
            {custom_song ? (
              <>
                <TextField name="artist" label="Artist" value={artist} onChange={(value) => { set_artist(value); set_errors((current) => ({ ...current, artist: undefined })); }} error={errors.artist} max_length={60} />
                <SelectField name="genre" label="Genre" value={genre} options={genre_options} onChange={set_genre} />
              </>
            ) : null}
          </div>

          <div className="action_bar" role="group" aria-label="Queue Actions">
            <Button variant="primary" icon="plus" onClick={() => reserve(false)} disabled={working} loading={busy === 'reserve'} loading_label="Reserving...">
              Reserve
            </Button>
            <Button icon="arrow_right" onClick={() => reserve(true)} disabled={working} loading={busy === 'priority'} loading_label="Adding...">
              Priority
            </Button>
            <Button icon="search" onClick={search} disabled={working} loading={busy === 'search'} loading_label="Searching...">
              Search
            </Button>
            <Button variant="danger" icon="trash" onClick={cancel} disabled={working} loading={busy === 'cancel'} loading_label="Cancelling...">
              Cancel
            </Button>
            <Button icon="play" onClick={() => void traverse()} disabled={working} loading={busy === 'traverse'} loading_label="Walking...">
              Traverse
            </Button>
          </div>

          <p className="action_hint" role="status" aria-live="polite">
            {status || 'Choose A Song From The Catalog Or Type Your Own, Enter The Singer, Then Press Reserve.'}
          </p>
        </>
      ) : (
        <div className="info_banner" role="status">
          <Icon name="info" size={18} />
          <span className="banner_text">You Have View Only Access. Request A Song And An Admin Will Review It.</span>
          <Button icon="plus" onClick={() => set_requesting(true)}>
            Request A Song
          </Button>
        </div>
      )}

      <div
        className={`drop_zone${over ? ' is_over' : ''}`}
        onDragOver={can_manage ? (event) => { event.preventDefault(); set_over(true); } : undefined}
        onDragLeave={can_manage ? () => set_over(false) : undefined}
        onDrop={can_manage ? (event) => { event.preventDefault(); drop_song(event.dataTransfer.getData('text/plain'), false); } : undefined}
      >
        {songs.length === 0 ? (
          <StatePanel kind="empty" title="The Queue Is Empty" message={can_manage ? 'Drag a song from the catalog and drop it here, or type a title and press Reserve.' : 'No songs have been reserved yet.'} />
        ) : (
          <NodeChain songs={songs} selected_id={selected_id} flash_id={flash_id} visiting_id={visiting_id} onSelect={select} onDropSong={drop_song} />
        )}
      </div>
      {can_manage ? <p className="panel_note">Drop a song anywhere on the queue to reserve it at the end, or onto the first card to sing it next.</p> : null}

      {requesting ? (
        <RequestSongModal
          onClose={() => set_requesting(false)}
          onSent={() => {
            set_requesting(false);
            notify('success', 'Request Sent. An Admin Will Review It.');
          }}
        />
      ) : null}
    </section>
  );
}
