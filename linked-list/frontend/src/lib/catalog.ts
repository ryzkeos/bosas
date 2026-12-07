import type { Genre } from './types';

export interface CatalogSong {
  key: string;
  id: number;
  title: string;
  artist: string;
  genre: Genre;
}

export const genre_options: { value: Genre; label: string }[] = [
  { value: 'opm', label: 'OPM' },
  { value: 'pop', label: 'Pop' },
  { value: 'rock', label: 'Rock' },
  { value: 'ballad', label: 'Ballad' },
  { value: 'rnb', label: 'R&B' },
  { value: 'classic', label: 'Classic' },
];

export const genre_label = (genre: Genre): string => genre_options.find((option) => option.value === genre)?.label ?? genre;

export const to_catalog_song = (song: { id: number; title: string; artist: string; genre: Genre }): CatalogSong => ({ key: String(song.id), ...song });
