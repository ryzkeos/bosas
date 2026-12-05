import { transaction } from './database.js';
import { HttpError } from './http_utils.js';
import {
  delete_song_row,
  find_queue,
  find_song,
  insert_song_row,
  list_queue_song_rows,
  set_head,
  set_length,
  set_next,
} from './queries.js';
import type { Queue, Integrity, Placement, Song, SongInput } from './types.js';

export interface Mutation {
  song: Song | null;
  trace: string[];
}

const ref = (id: number | null): string => (id === null ? 'null' : `#${id}`);

export function get_queue(queue_id: number): Queue {
  const queue = find_queue(queue_id);
  if (!queue) throw new HttpError(404, 'queue not found');
  return queue;
}

function get_song(song_id: number): Song {
  const song = find_song(song_id);
  if (!song) throw new HttpError(404, 'song not found');
  return song;
}

function index_by_id(queue_id: number): Map<number, Song> {
  return new Map(list_queue_song_rows(queue_id).map((song) => [song.id, song]));
}

export function traverse(queue: Queue): Song[] {
  const nodes = index_by_id(queue.id);
  const seen = new Set<number>();
  const ordered: Song[] = [];
  let current_id = queue.head_id;
  while (current_id !== null) {
    if (seen.has(current_id)) throw new HttpError(500, 'the list loops back on itself');
    const node = nodes.get(current_id);
    if (!node) throw new HttpError(500, 'the list points to a missing song');
    seen.add(current_id);
    ordered.push(node);
    current_id = node.next_id;
  }
  return ordered;
}

function walk_to_index(queue: Queue, index: number): { node: Song; trace: string } {
  const nodes = index_by_id(queue.id);
  let current = queue.head_id === null ? undefined : nodes.get(queue.head_id);
  const path: string[] = [];
  for (let step = 0; current; step += 1) {
    path.push(ref(current.id));
    if (step === index) {
      return { node: current, trace: `walked ${step} hop${step === 1 ? '' : 's'}: ${path.join(' → ')}` };
    }
    current = current.next_id === null ? undefined : nodes.get(current.next_id);
  }
  throw new HttpError(500, 'the list is shorter than its recorded length');
}

function link_after(queue: Queue, node: Song, target: Song | null, trace: string[]): void {
  if (target === null) {
    set_next(node.id, queue.head_id);
    trace.push(`${ref(node.id)}.next = ${ref(queue.head_id)}`);
    set_head(queue.id, node.id);
    trace.push(`head = ${ref(node.id)}`);
    return;
  }
  const fresh_target = get_song(target.id);
  set_next(node.id, fresh_target.next_id);
  trace.push(`${ref(node.id)}.next = ${ref(fresh_target.next_id)}`);
  set_next(fresh_target.id, node.id);
  trace.push(`${ref(fresh_target.id)}.next = ${ref(node.id)}`);
}

function unlink(queue: Queue, node: Song, trace: string[]): void {
  const nodes = index_by_id(queue.id);
  let previous: Song | null = null;
  let current = queue.head_id === null ? undefined : nodes.get(queue.head_id);
  let hops = 0;
  while (current && current.id !== node.id) {
    previous = current;
    current = current.next_id === null ? undefined : nodes.get(current.next_id);
    hops += 1;
  }
  if (!current) throw new HttpError(500, 'the song is not reachable from the head');
  if (hops > 0) trace.push(`walked ${hops} hop${hops === 1 ? '' : 's'} to find the song before ${ref(node.id)}`);
  if (previous === null) {
    set_head(queue.id, node.next_id);
    trace.push(`head = ${ref(node.next_id)}`);
  } else {
    set_next(previous.id, node.next_id);
    trace.push(`${ref(previous.id)}.next = ${ref(node.next_id)}`);
  }
  set_next(node.id, null);
}

export function insert_song(queue_id: number, input: SongInput, placement: Placement): Mutation {
  return transaction(() => {
    const queue = get_queue(queue_id);
    const trace: string[] = [];
    let target: Song | null = null;

    if (placement.kind === 'tail' && queue.head_id !== null) {
      const walked = walk_to_index(queue, queue.length - 1);
      target = walked.node;
      trace.push(walked.trace);
    } else if (placement.kind === 'after') {
      const found = get_song(placement.song_id);
      if (found.queue_id !== queue.id) throw new HttpError(404, 'song not found');
      target = found;
    }

    const node = insert_song_row(queue.id, input);
    trace.push(`created ${ref(node.id)} with next = null`);
    link_after(queue, node, target, trace);
    set_length(queue.id, queue.length + 1);
    return { song: get_song(node.id), trace };
  });
}

export function remove_song(song_id: number): Mutation {
  return transaction(() => {
    const node = get_song(song_id);
    const queue = get_queue(node.queue_id);
    const trace: string[] = [];
    unlink(queue, node, trace);
    delete_song_row(node.id);
    trace.push(`${ref(node.id)} freed`);
    set_length(queue.id, queue.length - 1);
    return { song: null, trace };
  });
}

export function search_song(queue_id: number, title: string): { song: Song | null; position: number; trace: string[] } {
  const wanted = title.trim().toLowerCase();
  const trace: string[] = [];
  const queue = get_queue(queue_id);
  const nodes = traverse(queue);
  for (const [position, node] of nodes.entries()) {
    const hit = node.title.toLowerCase() === wanted;
    trace.push(`${ref(node.id)} "${node.title}"${hit ? ' found' : ' no match, follow next'}`);
    if (hit) return { song: node, position, trace };
  }
  trace.push('reached null, not found');
  return { song: null, position: -1, trace };
}

export function verify_queue(queue_id: number): Integrity {
  const queue = get_queue(queue_id);
  const nodes = index_by_id(queue.id);
  const problems: string[] = [];
  const seen = new Set<number>();
  let current_id = queue.head_id;
  while (current_id !== null) {
    if (seen.has(current_id)) {
      problems.push(`the list loops back to ${ref(current_id)}`);
      break;
    }
    const node = nodes.get(current_id);
    if (!node) {
      problems.push(`${ref(current_id)} is missing`);
      break;
    }
    seen.add(current_id);
    current_id = node.next_id;
  }
  if (seen.size !== queue.length) problems.push(`length says ${queue.length} but the list has ${seen.size}`);
  const orphans = [...nodes.keys()].filter((id) => !seen.has(id));
  if (orphans.length > 0) problems.push(`unreachable songs: ${orphans.map(ref).join(', ')}`);
  const pointed = new Map<number, number>();
  for (const node of nodes.values()) {
    if (node.next_id !== null) pointed.set(node.next_id, (pointed.get(node.next_id) ?? 0) + 1);
  }
  for (const [id, count] of pointed) {
    if (count > 1) problems.push(`${ref(id)} is pointed to by ${count} songs`);
  }
  return { ok: problems.length === 0, problems };
}
