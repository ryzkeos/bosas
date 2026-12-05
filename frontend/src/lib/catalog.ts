import type { Genre } from './types';

export interface CatalogSong {
  key: string;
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

const rows: [Genre, string, string[]][] = [
  ['opm', 'Rio', ['Island Breeze', 'Jeepney Love']],
  ['opm', 'Lea', ['Summer In Manila', 'Rainy Day Chorus']],
  ['pop', 'Nova Lane', ['Neon Hearts', 'Sugar Rush']],
  ['pop', 'Kiko', ['Dance With Me Tonight']],
  ['rock', 'The Static', ['Midnight Highway', 'Broken Amps']],
  ['rock', 'Dex', ['Fire In The Rain']],
  ['ballad', 'Mara', ['Moonlight Duet', 'Stay Until Morning']],
  ['ballad', 'Ben', ['Letters Never Sent']],
  ['rnb', 'Velvet Tone', ['Slow Motion', 'Golden Hour']],
  ['rnb', 'Jay', ['Smooth Sailing']],
  ['classic', 'The Old Radio', ['Sunday Waltz', 'Evening Train']],
  ['classic', 'Rosa', ['Garden Of Roses']],
];

export const catalog: CatalogSong[] = rows.flatMap(([genre, artist, titles]) => titles.map((title) => ({ key: `${artist}|${title}`, title, artist, genre })));

export const find_in_catalog = (title: string): CatalogSong | undefined => catalog.find((song) => song.title.toLowerCase() === title.trim().toLowerCase());
