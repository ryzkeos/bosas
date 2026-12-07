import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import { create_client } from './client.js';
import './setup.js';

const { create_server } = await import('../src/server.js');
const { db } = await import('../src/database.js');
const { ensure_admin } = await import('../src/users.js');

const server = create_server();
let admin: ReturnType<typeof create_client>;
let member: ReturnType<typeof create_client>;
let member_id = 0;

before(async () => {
  db.exec('DELETE FROM songs; DELETE FROM queues; DELETE FROM users; DELETE FROM sqlite_sequence;');
  await ensure_admin();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  admin = create_client(base);
  member = create_client(base);
  await admin.call('POST', '/api/auth/login', { email: 'admin@local.com', password: 'admin777' });
  const created = await admin.call('POST', '/api/admin/users', { name: 'Mia', email: 'mia@local.com', password: 'mia12345', role: 'user' });
  member_id = created.json.user.id;
  await member.call('POST', '/api/auth/login', { email: 'mia@local.com', password: 'mia12345' });
});

after(() => {
  server.close();
});

const song = (title: string) => ({ title, artist: 'Rio', genre: 'opm', singer: 'Mia' });

describe('profile', () => {
  test('returns the account with stats', async () => {
    const result = await member.call('GET', '/api/profile');
    assert.equal(result.status, 200);
    assert.equal(result.json.user.email, 'mia@local.com');
    assert.equal(result.json.user.active, true);
    assert.equal(result.json.stats.logins, 1);
    assert.equal(result.json.stats.requests.pending, 0);
  });

  test('name and email can change but not to a taken email', async () => {
    assert.equal((await member.call('PATCH', '/api/profile', { name: 'Mia R', email: 'admin@local.com' })).status, 409);
    assert.equal((await member.call('PATCH', '/api/profile', { name: 'Mia R', email: 'not-an-email' })).status, 400);
    const ok = await member.call('PATCH', '/api/profile', { name: 'Mia R', email: 'MIA.R@local.com' });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.user.name, 'Mia R');
    assert.equal(ok.json.user.email, 'mia.r@local.com');
  });

  test('password change needs the current password', async () => {
    assert.equal((await member.call('POST', '/api/profile/password', { current_password: 'wrong', new_password: 'newpass123' })).status, 403);
    assert.equal((await member.call('POST', '/api/profile/password', { current_password: 'mia12345', new_password: 'short' })).status, 400);
    assert.equal((await member.call('POST', '/api/profile/password', { current_password: 'mia12345', new_password: 'mia12345' })).status, 400);
    assert.equal((await member.call('POST', '/api/profile/password', { current_password: 'mia12345', new_password: 'newpass123' })).status, 204);
    const fresh = create_client(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    assert.equal((await fresh.call('POST', '/api/auth/login', { email: 'mia.r@local.com', password: 'mia12345' })).status, 401);
    assert.equal((await fresh.call('POST', '/api/auth/login', { email: 'mia.r@local.com', password: 'newpass123' })).status, 200);
  });
});

describe('profile photo', () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  test('upload stores the picture and the user only carries a version stamp', async () => {
    const saved = await member.call('PUT', '/api/profile/avatar', { image: png });
    assert.equal(saved.status, 200);
    assert.ok(saved.json.user.avatar_updated_at);
    assert.equal('avatar' in saved.json.user, false);
    const served = await member.raw('GET', `/api/users/${member_id}/avatar`);
    assert.equal(served.status, 200);
    assert.equal(served.type, 'image/png');
    assert.equal(served.bytes[0], 0x89);
  });

  test('only real jpeg, png or webp data is accepted', async () => {
    assert.equal((await member.call('PUT', '/api/profile/avatar', { image: png.replace('image/png', 'image/jpeg') })).status, 400);
    assert.equal((await member.call('PUT', '/api/profile/avatar', { image: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' })).status, 400);
    assert.equal((await member.call('PUT', '/api/profile/avatar', { image: 'nope' })).status, 400);
    assert.equal((await member.call('PUT', '/api/profile/avatar', {})).status, 400);
    const big = `data:image/png;base64,${Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(160 * 1024)]).toString('base64')}`;
    assert.equal((await member.call('PUT', '/api/profile/avatar', { image: big })).status, 400);
  });

  test('remove clears the picture', async () => {
    const removed = await member.call('DELETE', '/api/profile/avatar');
    assert.equal(removed.json.user.avatar_updated_at, null);
    assert.equal((await member.raw('GET', `/api/users/${member_id}/avatar`)).status, 404);
  });
});

describe('song requests', () => {
  let request_id = 0;

  test('a standard user can request but not touch the queue', async () => {
    assert.equal((await member.call('POST', '/api/queue/songs', song('Nope'))).status, 403);
    const created = await member.call('POST', '/api/requests', song('Island Breeze'));
    assert.equal(created.status, 201);
    assert.equal(created.json.request.status, 'pending');
    request_id = created.json.request.id;
    assert.equal((await member.call('POST', '/api/requests', song('island breeze'))).status, 409);
    assert.equal((await member.call('POST', '/api/requests', { ...song('Bad'), genre: 'polka' })).status, 400);
    assert.equal((await member.call('GET', '/api/requests/mine')).json.requests.length, 1);
  });

  test('pending requests are capped', async () => {
    for (const title of ['B', 'C', 'D', 'E']) assert.equal((await member.call('POST', '/api/requests', song(title))).status, 201);
    assert.equal((await member.call('POST', '/api/requests', song('F'))).status, 409);
  });

  test('only admins see the inbox and approve into the queue', async () => {
    assert.equal((await member.call('GET', '/api/admin/requests')).status, 403);
    assert.equal((await member.call('POST', `/api/admin/requests/${request_id}/approve`, {})).status, 403);
    const inbox = await admin.call('GET', '/api/admin/requests?status=pending');
    assert.equal(inbox.json.requests.length, 5);
    assert.equal(inbox.json.counts.pending, 5);
    await admin.call('POST', '/api/queue/songs', song('Head'));
    const approved = await admin.call('POST', `/api/admin/requests/${request_id}/approve`, { priority: true });
    assert.equal(approved.status, 200);
    assert.equal(approved.json.request.status, 'approved');
    assert.deepEqual(approved.json.songs.map((item: { title: string }) => item.title), ['Head', 'Island Breeze']);
    assert.ok(approved.json.integrity.ok);
    assert.equal((await admin.call('POST', `/api/admin/requests/${request_id}/approve`, {})).status, 409);
  });

  test('reject records a note and users can cancel their own pending request', async () => {
    const pending = (await member.call('GET', '/api/requests/mine')).json.requests.filter((item: { status: string }) => item.status === 'pending');
    const rejected = await admin.call('POST', `/api/admin/requests/${pending[0].id}/reject`, { note: 'already played' });
    assert.equal(rejected.json.request.status, 'rejected');
    assert.equal(rejected.json.request.note, 'already played');
    assert.equal((await member.call('DELETE', `/api/requests/${pending[1].id}`)).status, 204);
    assert.equal((await member.call('DELETE', `/api/requests/${pending[1].id}`)).status, 409);
    assert.equal((await member.call('DELETE', '/api/requests/9999')).status, 404);
    const stats = (await member.call('GET', '/api/profile')).json.stats.requests;
    assert.equal(stats.approved, 1);
    assert.equal(stats.rejected, 1);
    assert.equal(stats.cancelled, 1);
    assert.equal(stats.pending, 2);
  });
});

describe('admin accounts', () => {
  test('edit name and email, with the same guards as the profile', async () => {
    assert.equal((await admin.call('PATCH', `/api/admin/users/${member_id}`, {})).status, 400);
    assert.equal((await admin.call('PATCH', `/api/admin/users/${member_id}`, { email: 'admin@local.com' })).status, 409);
    const edited = await admin.call('PATCH', `/api/admin/users/${member_id}`, { name: 'Mia Cruz' });
    assert.equal(edited.json.user.name, 'Mia Cruz');
  });

  test('a disabled account cannot log in and loses its session', async () => {
    const off = await admin.call('PATCH', `/api/admin/users/${member_id}`, { active: false });
    assert.equal(off.json.user.active, false);
    assert.equal((await member.call('GET', '/api/profile')).status, 401);
    const fresh = create_client(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    assert.equal((await fresh.call('POST', '/api/auth/login', { email: 'mia.r@local.com', password: 'newpass123' })).status, 403);
    await admin.call('PATCH', `/api/admin/users/${member_id}`, { active: true });
    assert.equal((await fresh.call('POST', '/api/auth/login', { email: 'mia.r@local.com', password: 'newpass123' })).status, 200);
  });

  test('an admin can reset a password', async () => {
    assert.equal((await admin.call('POST', `/api/admin/users/${member_id}/password`, { password: 'short' })).status, 400);
    assert.equal((await admin.call('POST', `/api/admin/users/${member_id}/password`, { password: 'reset12345' })).status, 204);
    const fresh = create_client(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    assert.equal((await fresh.call('POST', '/api/auth/login', { email: 'mia.r@local.com', password: 'reset12345' })).status, 200);
  });

  test('the last active admin is protected', async () => {
    const me = (await admin.call('GET', '/api/auth/me')).json.user;
    assert.equal((await admin.call('PATCH', `/api/admin/users/${me.id}`, { active: false })).status, 409);
    assert.equal((await admin.call('PATCH', `/api/admin/users/${me.id}`, { role: 'user' })).status, 409);
    assert.equal((await admin.call('DELETE', `/api/admin/users/${me.id}`)).status, 409);
  });

  test('activity can be filtered by action and searched', async () => {
    const all = await admin.call('GET', '/api/admin/activity');
    assert.equal(all.status, 200);
    assert.ok(all.json.total > 5);
    const logins = await admin.call('GET', '/api/admin/activity?action=login');
    assert.ok(logins.json.items.every((item: { action: string }) => item.action === 'login'));
    const searched = await admin.call('GET', '/api/admin/activity?q=island');
    assert.ok(searched.json.items.length > 0);
    assert.equal((await admin.call('GET', '/api/admin/activity?q=%25')).json.items.length, 0);
    assert.equal((await admin.call('GET', '/api/admin/activity?action=nope')).status, 400);
    assert.equal((await member.call('GET', '/api/admin/activity')).status, 403);
  });

  test('overview counts pending requests and disabled accounts', async () => {
    const overview = (await admin.call('GET', '/api/admin/overview')).json;
    assert.equal(overview.pending_requests, 2);
    assert.equal(overview.disabled_count, 0);
  });
});
