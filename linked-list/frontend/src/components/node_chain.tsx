import { useEffect, useRef, type DragEvent, type KeyboardEvent } from 'react';
import { genre_label } from '../lib/catalog';
import { address } from '../lib/format';
import type { Song } from '../lib/types';
import { Icon } from './icons';

interface NodeChainProps {
  songs: Song[];
  selected_id: number | null;
  flash_id: number | null;
  visiting_id: number | null;
  onSelect: (song: Song) => void;
  onDropSong: (key: string, play_next: boolean) => void;
}

export function NodeChain({ songs, selected_id, flash_id, visiting_id, onSelect, onDropSong }: NodeChainProps) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visiting_id === null) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.current?.querySelector(`[data-song="${visiting_id}"]`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [visiting_id]);

  const on_key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const nodes = Array.from(root.current?.querySelectorAll<HTMLElement>('button.node') ?? []);
    const index = nodes.indexOf(document.activeElement as HTMLElement);
    if (index === -1) return;
    event.preventDefault();
    nodes[Math.min(nodes.length - 1, Math.max(0, index + (event.key === 'ArrowRight' ? 1 : -1)))]?.focus();
  };

  const drop_on = (play_next: boolean) => (event: DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onDropSong(event.dataTransfer.getData('text/plain'), play_next);
  };

  return (
    <div className="chain" ref={root} role="list" aria-label="Song Queue" onKeyDown={on_key}>
      {songs.map((song, index) => (
        <div key={song.id} className="chain_item" role="listitem" data-song={song.id} onDragOver={index === 0 ? (event) => event.preventDefault() : undefined} onDrop={index === 0 ? drop_on(true) : undefined}>
          <button
            type="button"
            className={`node genre_${song.genre}${index === 0 ? ' is_head' : ''}${selected_id === song.id ? ' is_selected' : ''}${flash_id === song.id ? ' is_flash' : ''}${visiting_id === song.id ? ' is_visiting' : ''}`}
            aria-pressed={selected_id === song.id}
            onClick={() => onSelect(song)}
            aria-label={`${index === 0 ? 'Now playing' : 'Reserved'}: ${song.title} by ${song.artist}, singer ${song.singer}, address ${address(song.id)}, next ${address(song.next_id)}`}
          >
            <span className="node_top">
              <span className="node_address">{address(song.id)}</span>
              <span className="node_position">{index === 0 ? 'Now Playing' : 'Reserved'}</span>
            </span>
            <span className="node_title" title={song.title}>
              {song.title}
            </span>
            <span className="node_kind">
              <span className="node_dot" aria-hidden="true" />
              {song.singer} · {genre_label(song.genre)}
            </span>
            <span className="node_next">
              <span>Next</span>
              <span className="node_arrow" aria-hidden="true">
                <Icon name="arrow_right" size={14} />
              </span>
              <strong>{address(song.next_id)}</strong>
            </span>
          </button>
          {index < songs.length - 1 ? (
            <span className="chain_link" aria-hidden="true">
              <Icon name="arrow_right" size={22} />
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
