const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');

// Isolated temporary data file per test file process
const tempDir = path.join(os.tmpdir(), `smartspend-regression-${process.pid}-${Date.now()}`);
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

async function request(method, endpoint, { body, rawBody, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };
  if (rawBody !== undefined) {
    opts.headers['Content-Type'] = opts.headers['Content-Type'] || 'application/json';
    opts.body = rawBody;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = opts.headers['Content-Type'] || 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${endpoint}`, opts);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // keep null for non-JSON
  }
  return { status: res.status, body: json, headers: res.headers };
}

const basePayload = {
  title: 'Regression Coffee',
  amount: 100,
  category: 'Food',
  date: '2026-12-15',
  description: '',
};

test('BUG-01: rejects sub-paise amounts (0.004, 0.009, 0) that previously rounded to ₹0', async () => {
  for (const amount of [0.004, 0.009, '0.004', 0, '0', '0.00', -0.01, -50]) {
    const res = await request('POST', '/api/expenses', { body: { ...basePayload, amount } });
    assert.equal(res.status, 400, `Expected 400 for amount=${amount}`);
    assert.ok(res.body.errors?.amount, 'Should include field-level amount error');
  }
});

test('BUG-01: accepts minimum valid currency amount ₹0.01 and stores exact paise', async () => {
  const res = await request('POST', '/api/expenses', { body: { ...basePayload, amount: 0.01 } });
  assert.equal(res.status, 201);
  assert.equal(res.body.amount, 0.01);
  await request('DELETE', `/api/expenses/${res.body.id}`);
});

test('BUG-02: rejects >2 decimal places, hex strings, scientific notation, booleans & arrays', async () => {
  const badAmounts = [12.345, '12.345', 1.005, '0x10', '0XFF', '1e3', '1e-3', true, false, [50], { value: 50 }, Infinity, NaN, ''];
  for (const amount of badAmounts) {
    const res = await request('POST', '/api/expenses', { body: { ...basePayload, amount } });
    assert.equal(res.status, 400, `Expected 400 for amount=${JSON.stringify(amount)}`);
    assert.ok(res.body.errors?.amount);
  }
});

test('BUG-02: accepts numeric strings with up to 2 decimals (e.g. "250.50") and stores numeric value', async () => {
  const res = await request('POST', '/api/expenses', { body: { ...basePayload, amount: '250.50' } });
  assert.equal(res.status, 201);
  assert.equal(res.body.amount, 250.5);
  assert.equal(typeof res.body.amount, 'number');
  await request('DELETE', `/api/expenses/${res.body.id}`);
});

test('BUG-04: default list order matches recentTransactions and amount sort tie-breaks are stable', async () => {
  const now = new Date();
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-28`; // no seed items on 28th
  const ids = [];
  try {
    const a = await request('POST', '/api/expenses', {
      body: { ...basePayload, title: 'SameDay First', amount: 200, date: day },
    });
    await new Promise((r) => setTimeout(r, 15));
    const b = await request('POST', '/api/expenses', {
      body: { ...basePayload, title: 'SameDay Second', amount: 200, date: day },
    });
    await new Promise((r) => setTimeout(r, 15));
    const c = await request('POST', '/api/expenses', {
      body: { ...basePayload, title: 'SameDay Third', amount: 200, date: day },
    });
    ids.push(a.body.id, b.body.id, c.body.id);

    const list = (await request('GET', '/api/expenses')).body;
    const recent = (await request('GET', '/api/analytics/summary')).body.recentTransactions;
    const expected = ['SameDay Third', 'SameDay Second', 'SameDay First'];

    const listTitles = list.filter((e) => e.date === day).map((e) => e.title);
    const recentTitles = recent.filter((e) => e.date === day).map((e) => e.title);

    assert.deepEqual(listTitles, expected);
    assert.deepEqual(recentTitles, expected, 'recentTransactions must match default list order for same date');

    const amountAsc = (await request('GET', '/api/expenses?sortBy=amount&order=asc')).body;
    const ourIds = new Set(ids);
    assert.deepEqual(
      amountAsc.filter((e) => ourIds.has(e.id)).map((e) => e.title),
      expected,
      'Equal amounts tie-break newest-first regardless of asc direction'
    );

    const amountDesc = (await request('GET', '/api/expenses?sortBy=amount&order=desc')).body;
    assert.deepEqual(
      amountDesc.filter((e) => ourIds.has(e.id)).map((e) => e.title),
      expected,
      'Equal amounts tie-break newest-first on desc direction too'
    );
  } finally {
    await Promise.all(ids.map((id) => request('DELETE', `/api/expenses/${id}`)));
  }
});

test('BUG-05: 404 DELETE and 404 PUT do not modify or rewrite the data file on disk', async () => {
  const dataFile = process.env.EXPENSES_DATA_FILE;
  await request('GET', '/api/expenses'); // ensure initialized

  // Stamp a distinctive historical mtime so any rewrite is unmistakable
  const stamp = new Date('2020-01-02T03:04:05.000Z');
  await fs.utimes(dataFile, stamp, stamp);
  const beforeStat = await fs.stat(dataFile);
  const beforeContent = await fs.readFile(dataFile, 'utf8');

  const del = await request('DELETE', '/api/expenses/non-existent-id-404');
  assert.equal(del.status, 404);
  assert.equal(del.body.message, 'Expense not found with the given ID.');

  const put = await request('PUT', '/api/expenses/non-existent-id-404', { body: basePayload });
  assert.equal(put.status, 404);

  const afterStat = await fs.stat(dataFile);
  const afterContent = await fs.readFile(dataFile, 'utf8');
  assert.equal(afterStat.mtimeMs, beforeStat.mtimeMs, 'mtime must be unchanged on no-op mutations');
  assert.equal(afterContent, beforeContent, 'file contents must be unchanged on no-op mutations');
});

test('BUG-06: CORS restricts origins via allowlist and sets security headers', async () => {
  const allowed = await request('GET', '/api/expenses', {
    headers: { Origin: 'http://localhost:5173' },
  });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.equal(allowed.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(allowed.headers.get('x-frame-options'), 'DENY');
  assert.equal(allowed.headers.get('referrer-policy'), 'no-referrer');

  const preflightAllowed = await request('OPTIONS', '/api/expenses', {
    headers: {
      Origin: 'http://localhost:5173',
      'Access-Control-Request-Method': 'DELETE',
      'Access-Control-Request-Headers': 'Content-Type',
    },
  });
  assert.equal(preflightAllowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.match(preflightAllowed.headers.get('access-control-allow-methods') || '', /DELETE/);

  const disallowed = await request('GET', '/api/expenses', {
    headers: { Origin: 'https://malicious-example.com' },
  });
  assert.equal(disallowed.headers.get('access-control-allow-origin'), null, 'Disallowed origin must not receive ACAO header');

  const preflightDisallowed = await request('OPTIONS', '/api/expenses', {
    headers: {
      Origin: 'https://malicious-example.com',
      'Access-Control-Request-Method': 'DELETE',
    },
  });
  assert.equal(preflightDisallowed.headers.get('access-control-allow-origin'), null);
  assert.equal(preflightDisallowed.headers.get('access-control-allow-methods'), null);

  // Non-browser clients (no Origin header, e.g. Postman/curl) still work normally
  const noOrigin = await request('GET', '/api/health');
  assert.equal(noOrigin.status, 200);
  assert.equal(noOrigin.headers.get('access-control-allow-origin'), null);
});

test('Search keyword matches description as well as title (case-insensitive)', async () => {
  const created = await request('POST', '/api/expenses', {
    body: {
      ...basePayload,
      title: 'Monthly Pass',
      description: 'AutoRickshawMetroCommute pass renewal',
      category: 'Travel',
      amount: 320,
      date: '2026-12-10',
    },
  });
  assert.equal(created.status, 201);

  const byDesc = await request('GET', '/api/expenses?search=autorickshawmetro');
  assert.ok(byDesc.body.some((e) => e.id === created.body.id), 'Keyword in description should match');

  const byTitle = await request('GET', '/api/expenses?search=monthly pass');
  assert.ok(byTitle.body.some((e) => e.id === created.body.id));

  const noMatch = await request('GET', '/api/expenses?search=zzzznotfound999');
  assert.equal(noMatch.body.length, 0);

  await request('DELETE', `/api/expenses/${created.body.id}`);
});

test('Malformed requests (array body, null body, >100KB payload, text/plain, bad syntax) return clean JSON errors', async () => {
  const arr = await request('POST', '/api/expenses', { body: [1, 2, 3] });
  assert.equal(arr.status, 400);
  assert.ok(arr.body.message);
  assert.ok(arr.body.errors?.body);

  const nul = await request('POST', '/api/expenses', { rawBody: 'null' });
  assert.equal(nul.status, 400);
  assert.ok(nul.body.message);

  const big = await request('POST', '/api/expenses', {
    body: { ...basePayload, description: 'x'.repeat(120 * 1024) },
  });
  assert.equal(big.status, 413);
  assert.ok(big.body.message);

  const plain = await request('POST', '/api/expenses', {
    rawBody: JSON.stringify(basePayload),
    headers: { 'Content-Type': 'text/plain' },
  });
  assert.equal(plain.status, 400);
  assert.ok(plain.body.message);

  const badSyntax = await request('POST', '/api/expenses', { rawBody: '{"title": broken' });
  assert.equal(badSyntax.status, 400);
  assert.equal(badSyntax.body.message, 'Invalid JSON payload in request body.');

  const patch = await request('PATCH', '/api/expenses', { body: {} });
  assert.equal(patch.status, 404);
  assert.ok(patch.body.message);
});

test('Mass assignment is prevented: client id, createdAt, updatedAt and unknown fields are ignored', async () => {
  const res = await request('POST', '/api/expenses', {
    body: {
      ...basePayload,
      id: 'attacker-controlled-id',
      createdAt: '2000-01-01T00:00:00.000Z',
      updatedAt: '2000-01-01T00:00:00.000Z',
      isAdmin: true,
    },
  });
  assert.equal(res.status, 201);
  assert.notEqual(res.body.id, 'attacker-controlled-id');
  assert.notEqual(res.body.createdAt, '2000-01-01T00:00:00.000Z');
  assert.equal(res.body.isAdmin, undefined);

  const put = await request('PUT', `/api/expenses/${res.body.id}`, {
    body: { ...basePayload, id: 'hijacked', createdAt: '1999-01-01T00:00:00.000Z' },
  });
  assert.equal(put.status, 200);
  assert.equal(put.body.id, res.body.id);
  assert.equal(put.body.createdAt, res.body.createdAt, 'createdAt must be preserved on update');

  await request('DELETE', `/api/expenses/${res.body.id}`);
});

test('Concurrent POSTs (40 parallel requests) all persist uniquely without data loss or JSON corruption', async () => {
  const count = 40;
  const responses = await Promise.all(
    Array.from({ length: count }, (_, i) =>
      request('POST', '/api/expenses', {
        body: { ...basePayload, title: `Concurrent Item ${i}`, amount: 10 + i },
      })
    )
  );
  assert.ok(responses.every((r) => r.status === 201));

  const ids = responses.map((r) => r.body.id);
  assert.equal(new Set(ids).size, count, 'Every concurrent POST must get a unique UUID');

  const onDisk = JSON.parse(await fs.readFile(process.env.EXPENSES_DATA_FILE, 'utf8'));
  assert.ok(Array.isArray(onDisk));
  for (const id of ids) {
    assert.ok(onDisk.some((e) => e.id === id), `Created ID ${id} must be persisted on disk`);
  }

  // Clean up created items via API so other tests see predictable totals
  await Promise.all(ids.map((id) => request('DELETE', `/api/expenses/${id}`)));
  const finalList = await request('GET', '/api/expenses');
  assert.equal(finalList.body.length, 32, 'Returns to canonical 32 seed records after cleanup');
});
