import { insert_song, verify_queue } from './linked_list.js';
import { count_queues, insert_queue } from './queries.js';
import type { SongInput } from './types.js';

const sample_songs: SongInput[] = [
  { title: 'Island Breeze', artist: 'Rio', genre: 'opm', singer: 'Rio' },
  { title: 'Rainy Day Chorus', artist: 'Lea', genre: 'opm', singer: 'Lea' },
  { title: 'Moonlight Duet', artist: 'Mara', genre: 'ballad', singer: 'Guest' },
  { title: 'Midnight Highway', artist: 'The Static', genre: 'rock', singer: 'Dan' },
];

export function seed_sample_data(): number | null {
  if (count_queues() > 0) return null;
  const queue = insert_queue('Karaoke Night');
  for (const input of sample_songs) insert_song(queue.id, input, { kind: 'tail' });
  const check = verify_queue(queue.id);
  if (!check.ok) throw new Error(`sample queue is broken: ${check.problems.join('; ')}`);
  return sample_songs.length;
}
