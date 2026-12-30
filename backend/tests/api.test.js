const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');

// Use an isolated temporary data file so tests never touch real user data
const tempDir = path.join(os.tmpdir(), `smartspend-test-${Date.now()}`);
process.env.EXPENSES_DATA_FILE = path.join(tempDir, 'expenses.json');

const { createApp } = require('../app');

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await fs.rm(tempDir, { recursive: true, force: true });
});

const api = async (method, endpoint, body, rawBody) => {
  const options = { method, headers: {} };
  if (rawBody !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = rawBody;
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${endpoint}`, options);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // ignore non-json
  }
  return { status: res.status, body: json };
};

const validPayload = {
  title: 'Test Coffee',
  amount: 180.5,
  category: 'Food',
  date: '2026-12-15',
  description: 'Cappuccino before lab session',
};

test('Health check responds with 200 OK', async () => {
  const res = await api('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('GET /api/expenses returns seeded array and persists file on disk', async () => {
  const res = await api('GET', '/api/expenses');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.length > 0);

  const raw = await fs.readFile(process.env.EXPENSES_DATA_FILE, 'utf8');
  const onDisk = JSON.parse(raw);
  assert.equal(onDisk.length, res.body.length);
});

test('POST /api/expenses creates an expense and persists it (201)', async () => {
  const res = await api('POST', '/api/expenses', validPayload);
  assert.equal(res.status, 201);
  assert.ok(res.body.id, 'Created expense must have an id');
  assert.equal(res.body.title, validPayload.title);
  assert.equal(res.body.amount, 180.5);
  assert.equal(res.body.category, 'Food');
  assert.equal(res.body.date, '2026-12-15');

  const fetched = await api('GET', `/api/expenses/${res.body.id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.title, 'Test Coffee');

  // Verify on disk
  const onDisk = JSON.parse(await fs.readFile(process.env.EXPENSES_DATA_FILE, 'utf8'));
  assert.ok(onDisk.some((e) => e.id === res.body.id));
});

test('POST /api/expenses rejects invalid inputs with 400 and field errors', async () => {
  const cases = [
    { ...validPayload, title: '' },
    { ...validPayload, title: '   ' },
    { ...validPayload, title: 'a'.repeat(101) },
    { ...validPayload, amount: 0 },
    { ...validPayload, amount: -50 },
    { ...validPayload, amount: 'abc' },
    { ...validPayload, amount: null },
    { ...validPayload, category: 'InvalidCategory' },
    { ...validPayload, date: '2026-02-30' },
    { ...validPayload, date: '15-12-2026' },
    { ...validPayload, description: 'x'.repeat(301) },
  ];

  for (const payload of cases) {
    const res = await api('POST', '/api/expenses', payload);
    assert.equal(res.status, 400, `Expected 400 for ${JSON.stringify(payload)}`);
    assert.ok(res.body.errors && typeof res.body.errors === 'object');
  }

  // Malformed JSON syntax
  const badJson = await api('POST', '/api/expenses', undefined, '{ "title": broken');
  assert.equal(badJson.status, 400);
});

test('GET /api/expenses/:id returns 404 for non-existent ID', async () => {
  const res = await api('GET', '/api/expenses/does-not-exist-123');
  assert.equal(res.status, 404);
  assert.ok(res.body.message);
});

test('PUT /api/expenses/:id updates valid records, rejects invalid and returns 404 when missing', async () => {
  const created = await api('POST', '/api/expenses', { ...validPayload, title: 'Original Title' });
  const id = created.body.id;

  const updatedPayload = {
    title: 'Updated Title',
    amount: 499.99,
    category: 'Shopping',
    date: '2026-12-20',
    description: 'Updated description',
  };

  const putRes = await api('PUT', `/api/expenses/${id}`, updatedPayload);
  assert.equal(putRes.status, 200);
  assert.equal(putRes.body.id, id);
  assert.equal(putRes.body.title, 'Updated Title');
  assert.equal(putRes.body.amount, 499.99);
  assert.equal(putRes.body.category, 'Shopping');

  // Confirm persistence
  const getRes = await api('GET', `/api/expenses/${id}`);
  assert.equal(getRes.body.title, 'Updated Title');

  // Invalid update -> 400
  const invalidPut = await api('PUT', `/api/expenses/${id}`, { ...updatedPayload, amount: -10 });
  assert.equal(invalidPut.status, 400);
  assert.ok(invalidPut.body.errors.amount);

  // Missing record -> 404 (even with invalid body, missing ID wins)
  const missingPut = await api('PUT', '/api/expenses/nonexistent-id', updatedPayload);
  assert.equal(missingPut.status, 404);
  const missingInvalidPut = await api('PUT', '/api/expenses/nonexistent-id', { title: '' });
  assert.equal(missingInvalidPut.status, 404);
});

test('DELETE /api/expenses/:id deletes record and returns 404 on repeat', async () => {
  const created = await api('POST', '/api/expenses', { ...validPayload, title: 'To Be Deleted' });
  const id = created.body.id;

  const del = await api('DELETE', `/api/expenses/${id}`);
  assert.equal(del.status, 200);
  assert.equal(del.body.expense.id, id);

  const afterGet = await api('GET', `/api/expenses/${id}`);
  assert.equal(afterGet.status, 404);

  const delAgain = await api('DELETE', `/api/expenses/${id}`);
  assert.equal(delAgain.status, 404);
});

test('Query filters (search, category, date, sort) work accurately', async () => {
  await api('POST', '/api/expenses', {
    title: 'UniqueQueryTarget Alpha',
    amount: 555,
    category: 'Travel',
    date: '2026-11-11',
    description: '',
  });
  await api('POST', '/api/expenses', {
    title: 'UniqueQueryTarget Beta',
    amount: 111,
    category: 'Travel',
    date: '2026-11-12',
    description: '',
  });

  const searched = await api('GET', '/api/expenses?search=uniquequerytarget');
  assert.equal(searched.status, 200);
  assert.equal(searched.body.length, 2);
  assert.ok(searched.body.every((e) => e.title.includes('UniqueQueryTarget')));

  const catFiltered = await api('GET', '/api/expenses?category=Travel&search=UniqueQueryTarget');
  assert.ok(catFiltered.body.every((e) => e.category === 'Travel'));

  const dateFiltered = await api('GET', '/api/expenses?date=2026-11-11');
  assert.ok(dateFiltered.body.every((e) => e.date === '2026-11-11'));

  const sorted = await api('GET', '/api/expenses?sortBy=amount&order=asc');
  for (let i = 1; i < sorted.body.length; i++) {
    assert.ok(sorted.body[i].amount >= sorted.body[i - 1].amount);
  }
});

test('GET /api/analytics/summary returns mathematically accurate aggregates', async () => {
  const all = (await api('GET', '/api/expenses')).body;
  const summaryRes = await api('GET', '/api/analytics/summary');
  assert.equal(summaryRes.status, 200);

  const s = summaryRes.body;
  const expectedTotal = Math.round(all.reduce((sum, e) => sum + e.amount, 0) * 100) / 100;
  assert.equal(s.transactionCount, all.length);
  assert.equal(s.totalExpenses, expectedTotal);

  const catSum = s.categorySummary.reduce((sum, c) => sum + c.total, 0);
  assert.ok(Math.abs(catSum - expectedTotal) < 0.05, 'Category totals must sum to total expenses');
  assert.equal(s.monthlySummary.length, 6);
  assert.ok(Array.isArray(s.recentTransactions));
  assert.ok(s.recentTransactions.length <= 5);
});

test('Unknown API routes return 404 JSON', async () => {
  const res = await api('GET', '/api/nonexistent');
  assert.equal(res.status, 404);
});
