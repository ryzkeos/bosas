import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import './setup.js';

const { db } = await import('../src/database.js');
const list = await import('../src/linked_list.js');
const { insert_queue, set_next } = await import('../src/queries.js');
import type { SongInput } from '../src/types.js';

const input = (title: string): SongInput => ({ title, artist: 'Rio', genre: 'opm', singer: 'Dan' });
const ids = (queue_id: number) => list.traverse(list.get_queue(queue_id)).map((song) => song.id);
const add = (queue_id: number, title: string) => list.insert_song(queue_id, input(title), { kind: 'tail' }).song!;

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

beforeEach(() => {
  db.exec('DELETE FROM songs; DELETE FROM queues; DELETE FROM sqlite_sequence;');
});

describe('insert', () => {
  test('first song becomes the head and points to null', () => {
    const queue = insert_queue('Night');
    const song = add(queue.id, 'a');
    assert.equal(list.get_queue(queue.id).head_id, song.id);
    assert.equal(song.next_id, null);
    assert.equal(list.get_queue(queue.id).length, 1);
  });

  test('tail appends and after head plays next, changing only two links', () => {
    const queue = insert_queue('Night');
    const a = add(queue.id, 'a');
    const b = add(queue.id, 'b');
    const { song, trace } = list.insert_song(queue.id, input('p'), { kind: 'after', song_id: a.id });
    assert.deepEqual(ids(queue.id), [a.id, song!.id, b.id]);
    assert.equal(trace.filter((line) => line.includes('.next =')).length, 2);
    assert.ok(list.verify_queue(queue.id).ok);
  });

  test('rejects a song from another queue', () => {
    const queue = insert_queue('Night');
    const other = insert_queue('Other');
    const foreign = add(other.id, 'x');
    assert.throws(() => list.insert_song(queue.id, input('a'), { kind: 'after', song_id: foreign.id }), /not found/);
    assert.equal(list.get_queue(queue.id).length, 0);
  });
});

describe('remove', () => {
  test('removes the head, a middle node and the tail', () => {
    const queue = insert_queue('Night');
    const nodes = ['a', 'b', 'c', 'd'].map((title) => add(queue.id, title));
    list.remove_song(nodes[1]!.id);
    assert.deepEqual(ids(queue.id), [nodes[0]!.id, nodes[2]!.id, nodes[3]!.id]);
    list.remove_song(nodes[0]!.id);
    assert.equal(list.get_queue(queue.id).head_id, nodes[2]!.id);
    list.remove_song(nodes[3]!.id);
    list.remove_song(nodes[2]!.id);
    assert.equal(list.get_queue(queue.id).head_id, null);
    assert.equal(list.get_queue(queue.id).length, 0);
    assert.ok(list.verify_queue(queue.id).ok);
  });

  test('a missing song is a 404', () => {
    assert.throws(() => list.remove_song(999), /not found/);
  });
});

describe('search', () => {
  test('finds a title ignoring case and reports each hop', () => {
    const queue = insert_queue('Night');
    ['One', 'Two', 'Three'].forEach((title) => add(queue.id, title));
    const hit = list.search_song(queue.id, 'tHrEe');
    assert.equal(hit.song?.title, 'Three');
    assert.equal(hit.position, 2);
    assert.equal(hit.trace.length, 3);
  });

  test('a missing title ends at null', () => {
    const queue = insert_queue('Night');
    add(queue.id, 'One');
    const miss = list.search_song(queue.id, 'Zzz');
    assert.equal(miss.song, null);
    assert.equal(miss.trace.at(-1), 'reached null, not found');
  });
});

describe('integrity', () => {
  test('detects a loop, an orphan and a wrong length', () => {
    const queue = insert_queue('Night');
    const a = add(queue.id, 'a');
    const b = add(queue.id, 'b');
    set_next(b.id, a.id);
    const loop = list.verify_queue(queue.id);
    assert.equal(loop.ok, false);
    assert.ok(loop.problems.some((problem) => problem.includes('loops back')));
    assert.throws(() => list.traverse(list.get_queue(queue.id)), /loops back/);
    set_next(b.id, null);
    set_next(a.id, null);
    const orphan = list.verify_queue(queue.id);
    assert.ok(orphan.problems.some((problem) => problem.includes('unreachable')));
    assert.ok(orphan.problems.some((problem) => problem.includes('length says 2')));
  });
});

describe('random operations match a plain array', () => {
  for (const seed of [1, 7, 42, 2026]) {
    test(`seed ${seed}`, () => {
      const random = mulberry32(seed);
      const queue = insert_queue('Model');
      const model: number[] = [];
      const pick = (max: number) => Math.floor(random() * max);
      for (let step = 0; step < 300; step += 1) {
        const roll = random();
        if (model.length === 0 || roll < 0.5) {
          if (model.length > 0 && random() < 0.5) {
            const created = list.insert_song(queue.id, input(`n${step}`), { kind: 'after', song_id: model[0]! }).song!.id;
            model.splice(1, 0, created);
          } else {
            model.push(add(queue.id, `n${step}`).id);
          }
        } else if (roll < 0.75) {
          list.remove_song(model.shift()!);
        } else {
          const at = pick(model.length);
          const title = list.traverse(list.get_queue(queue.id))[at]!.title;
          list.remove_song(list.search_song(queue.id, title).song!.id);
          model.splice(at, 1);
        }
        assert.deepEqual(ids(queue.id), model, `step ${step}`);
        assert.equal(list.get_queue(queue.id).length, model.length);
        const check = list.verify_queue(queue.id);
        assert.ok(check.ok, check.problems.join('; '));
      }
    });
  }
});
