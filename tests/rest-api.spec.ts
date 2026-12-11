import { test, expect } from '@playwright/test';

test.describe('Public REST API', () => {
  test('GET /api/users returns user list', async ({ request }) => {
    const res = await request.get('/api/users');
    expect(res.status()).toBe(200);
    const users = await res.json();
    expect(users.length).toBeGreaterThan(0);
    expect(users[0]).toMatchObject({ id: 1, fname: 'Karn', lname: 'Yong', username: 'karn.yong' });
  });

  test('search filters users', async ({ request }) => {
    const users = await (await request.get('/api/users', { params: { search: 'karn' } })).json();
    expect(users.length).toBeGreaterThan(0);
    for (const u of users) expect(`${u.fname} ${u.lname} ${u.username}`.toLowerCase()).toContain('karn');
  });

  test('pagination returns paging metadata', async ({ request }) => {
    const body = await (await request.get('/api/users', { params: { page: 1, per_page: 5 } })).json();
    expect(body).toMatchObject({ page: 1, per_page: 5 });
    expect(body.data).toHaveLength(5);
    expect(body.total_pages).toBe(Math.ceil(body.total / 5));
  });

  test('sort by id desc', async ({ request }) => {
    const users = await (await request.get('/api/users', { params: { sort_column: 'id', sort_order: 'desc' } })).json();
    const ids = users.map((u) => u.id);
    expect(ids).toEqual([...ids].sort((a, b) => b - a));
  });

  test('GET user detail / not found', async ({ request }) => {
    const ok = await request.get('/api/users/1');
    expect(ok.status()).toBe(200);
    expect((await ok.json()).user.email).toBe('karn.yong@melivecode.com');

    const missing = await request.get('/api/users/99999');
    expect(missing.status()).toBe(404);
    expect((await missing.json()).status).toBe('error');
  });

  test('user create → update → delete lifecycle', async ({ request }) => {
    const username = `pw.api${Date.now()}`;
    const created = await request.post('/api/users', {
      data: { fname: 'Api', lname: 'Test', username, password: '1234', email: `${username}@test.com`, avatar: 'https://www.melivecode.com/users/cat.png' },
    });
    expect(created.status()).toBe(201);
    const { id } = (await created.json()).user;

    const updated = await request.put(`/api/users/${id}`, { data: { fname: 'Updated' } });
    expect(updated.status()).toBe(200);
    expect((await updated.json()).user.fname).toBe('Updated');

    const deleted = await request.delete(`/api/users/${id}`);
    expect(deleted.status()).toBe(200);
    expect((await request.get(`/api/users/${id}`)).status()).toBe(404);
  });

  test('login returns JWT; wrong password → 401', async ({ request }) => {
    const ok = await request.post('/api/login', { data: { username: 'karn.yong', password: 'melivecode' } });
    expect(ok.status()).toBe(200);
    expect((await ok.json()).accessToken).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);

    const bad = await request.post('/api/login', { data: { username: 'karn.yong', password: 'nope' } });
    expect(bad.status()).toBe(401);
    expect((await bad.json()).message).toBe('Login failed');
  });

  test('auth endpoint needs a valid token', async ({ request }) => {
    expect((await request.get('/api/auth/user')).status()).toBe(403);
    expect((await request.get('/api/auth/user', { headers: { Authorization: 'Bearer abc' } })).status()).toBe(403);

    const { accessToken } = await (await request.post('/api/login', { data: { username: 'karn.yong', password: 'melivecode' } })).json();
    const me = await request.get('/api/auth/user', { headers: { Authorization: `Bearer ${accessToken}` } });
    expect(me.status()).toBe(200);
    expect((await me.json()).user.username).toBe('karn.yong');
  });

  test('attractions are localized (en vs th)', async ({ request }) => {
    const en = await (await request.get('/api/attractions/1')).json();
    const th = await (await request.get('/api/th/attractions/1')).json();
    expect(en.attraction.name).toBe('Phi Phi Islands');
    expect(th.attraction.name).toBe('หมู่เกาะพีพี');
    expect(th.attraction.coverimage).toBe(en.attraction.coverimage);
  });
});
