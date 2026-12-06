import { useEffect, useState } from 'react';
import { genre_label } from '../lib/catalog';
import type { Song } from '../lib/types';
import { Button } from './button';
import { Icon } from './icons';

interface NowPlayingProps {
  song: Song | undefined;
  next: Song | undefined;
  can_manage: boolean;
  busy: boolean;
  loading: boolean;
  onFinish: () => void;
}

const bars = [0, 1, 2, 3, 4, 5, 6];

function clock(total_seconds: number): string {
  const minutes = Math.floor(total_seconds / 60);
  const seconds = total_seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function use_elapsed(song_id: number | undefined): number {
  const [seconds, set_seconds] = useState(0);
  useEffect(() => {
    set_seconds(0);
    if (song_id === undefined) return;
    const timer = window.setInterval(() => set_seconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [song_id]);
  return seconds;
}

export function NowPlaying({ song, next, can_manage, busy, loading, onFinish }: NowPlayingProps) {
  const live = Boolean(song);
  const elapsed = use_elapsed(song?.id);

  return (
    <section className={`player${live ? ' is_live' : ' is_idle'}`} aria-label="Now Playing">
      <div className="player_art" aria-hidden="true">
        <span className="player_disc">
          <Icon name={live ? 'music' : 'volume'} size={34} />
        </span>
      </div>

      <div className="player_main">
        <div className="player_status">
          <span className="player_badge">{live ? 'Now Playing' : 'Stage Is Free'}</span>
          {live ? <span className="player_time">{clock(elapsed)} On Stage</span> : null}
        </div>
        <h2 className="player_title" title={song?.title}>
          {song ? song.title : 'No Song Playing'}
        </h2>
        <p className="player_meta">{song ? `${song.artist} · ${genre_label(song.genre)} · Sung By ${song.singer}` : 'Reserve A Song To Start The Show'}</p>
        <div className={`player_eq${live ? ' is_live' : ''}`} aria-hidden="true">
          {bars.map((bar) => (
            <span key={bar} style={{ animationDelay: `${bar * 0.13}s` }} />
          ))}
        </div>
      </div>

      <div className="player_side">
        <p className="player_next" title={next?.title}>
          <span className="player_next_label">Up Next</span>
          <strong>{next ? next.title : 'Nobody Is Waiting'}</strong>
          {next ? <span className="player_next_by">{next.singer}</span> : null}
        </p>
        {can_manage ? (
          <Button icon="skip" onClick={onFinish} disabled={!live || busy || loading} loading={busy && live} loading_label="Finishing...">
            Finish Or Skip
          </Button>
        ) : null}
      </div>
    </section>
  );
}
