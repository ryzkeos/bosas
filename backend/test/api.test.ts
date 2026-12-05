import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import './setup.js';

const { create_server } = await import('../src/server.js');
const { db } = await import('../src/database.js');
const { ensure_admin } = await import('../src/users.js');

let base = '';
let cookie = '';
const server = create_server();

before(async () => {
  db.exec('DELETE FROM songs; DELETE FROM queues; DELETE FROM users; DELETE FROM sqlite_sequence;');
  await ensure_admin();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, headers: response.headers, json: text ? JSON.parse(text) : null };
}

const song = (title: string, extra: Record<string, unknown> = {}) => ({ title, artist: 'Rio', genre: 'opm', singer: 'Dan', ...extra });

describe('auth', () => {
  test('every queue route needs a login', async () => {
    assert.equal((await call('GET', '/api/queue')).status, 401);
    assert.equal((await call('GET', '/api/auth/me')).json.user, null);
  });

  test('wrong password is refused and the right one sets a cookie', async () => {
    assert.equal((await call('POST', '/api/auth/login', { email: 'admin@local.com', password: 'nope' })).status, 401);
    const ok = await call('POST', '/api/auth/login', { email: 'ADMIN@local.com', password: 'admin777' });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.user.name, 'John Ruenz');
    assert.equal('password_hash' in ok.json.user, false);
    const set_cookie = ok.headers.get('set-cookie') ?? '';
    assert.match(set_cookie, /HttpOnly/);
    assert.match(set_cookie, /SameSite=Strict/);
    cookie = set_cookie.split(';')[0]!;
    assert.equal((await call('GET', '/api/auth/me')).json.user.email, 'admin@local.com');
  });
});

describe('queue', () => {
  test('an empty queue is created on first read', async () => {
    const first = await call('GET', '/api/queue');
    assert.equal(first.status, 200);
    assert.equal(first.json.songs.length, 0);
    assert.equal(first.json.queue.head_id, null);
  });

  test('reserve adds at the end and priority goes right after the head', async () => {
    await call('POST', '/api/queue/songs', song('A'));
    await call('POST', '/api/queue/songs', song('B'));
    const head = (await call('GET', '/api/queue')).json.songs[0];
    const priority = await call('POST', '/api/queue/songs', song('P', { placement: { kind: 'after', song_id: head.id } }));
    assert.equal(priority.status, 201);
    assert.deepEqual(priority.json.songs.map((item: { title: string }) => item.title), ['A', 'P', 'B']);
    assert.ok(priority.json.integrity.ok);
  });

  test('bad input is rejected', async () => {
    assert.equal((await call('POST', '/api/queue/songs', song('X', { genre: 'polka' }))).status, 400);
    assert.equal((await call('POST', '/api/queue/songs', song(''))).status, 400);
    assert.equal((await call('POST', '/api/queue/songs', song('X', { singer: '' }))).status, 400);
    assert.equal((await call('POST', '/api/queue/songs', song('X', { placement: { kind: 'after', song_id: 9999 } }))).status, 404);
  });

  test('search finds a title and reports the walk', async () => {
    const hit = await call('POST', '/api/queue/search', { title: 'p' });
    assert.equal(hit.json.found, true);
    assert.ok(hit.json.trace.at(-1).includes('found'));
    const miss = await call('POST', '/api/queue/search', { title: 'Nope' });
    assert.equal(miss.json.found, false);
    assert.equal(miss.json.trace.at(-1), 'reached null, not found');
  });

  test('cancel removes by title and finish removes the head', async () => {
    const cancelled = await call('POST', '/api/queue/cancel', { title: 'P' });
    assert.deepEqual(cancelled.json.songs.map((item: { title: string }) => item.title), ['A', 'B']);
    assert.equal((await call('POST', '/api/queue/cancel', { title: 'Nope' })).json.found, false);
    const finished = await call('POST', '/api/queue/finish', {});
    assert.deepEqual(finished.json.songs.map((item: { title: string }) => item.title), ['B']);
    assert.equal(finished.json.queue.length, 1);
    await call('POST', '/api/queue/finish', {});
    const empty = await call('POST', '/api/queue/finish', {});
    assert.equal(empty.json.songs.length, 0);
    assert.deepEqual(empty.json.trace, ['the queue is empty']);
  });
});
