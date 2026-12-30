import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { expenseApi, request, ApiError } from '../src/api/expenseApi.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('expenseApi.getExpenses fetches JSON and encodes query params', async () => {
  let capturedUrl = '';
  globalThis.fetch = async (url, opts) => {
    capturedUrl = url;
    assert.ok(opts.signal instanceof AbortSignal);
    return new Response(JSON.stringify([{ id: '1', title: 'Rent', amount: 1000 }]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  const list = await expenseApi.getExpenses({ search: 'rent', category: 'Rent' });
  assert.equal(capturedUrl, '/api/expenses?search=rent&category=Rent');
  assert.equal(list.length, 1);
});

test('request throws ApiError with status and field errors on 400 responses', async () => {
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({ message: 'Validation failed.', errors: { amount: 'Amount must be greater than zero.' } }),
      { status: 400 }
    );
  await assert.rejects(
    () => expenseApi.createExpense({ amount: -1 }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 400);
      assert.equal(err.errors.amount, 'Amount must be greater than zero.');
      return true;
    }
  );
});

test('request throws clean ApiError when server returns non-JSON HTML', async () => {
  globalThis.fetch = async () => new Response('<html>Bad Gateway</html>', { status: 502 });
  await assert.rejects(
    () => expenseApi.getExpenses(),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 502);
      assert.equal(err.message, 'Unexpected response from the server.');
      return true;
    }
  );
});

test('request maps network failure to friendly unreachable-server error', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('fetch failed');
  };
  await assert.rejects(
    () => expenseApi.getExpenses(),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 0);
      assert.match(err.message, /Cannot reach the server/);
      return true;
    }
  );
});

test('request aborts hanging requests after timeoutMs and reports a timeout error', async () => {
  let observedAbort = false;
  globalThis.fetch = (url, opts) =>
    new Promise((resolve, reject) => {
      opts.signal.addEventListener('abort', () => {
        observedAbort = true;
        const err = new Error('Aborted');
        err.name = 'AbortError';
        reject(err);
      });
    });

  await assert.rejects(
    () => request('/expenses', {}, 40),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 0);
      assert.match(err.message, /timed out/);
      return true;
    }
  );
  assert.equal(observedAbort, true, 'Underlying fetch signal must be aborted');
});

test('request respects caller-provided AbortSignal cancellation', async () => {
  globalThis.fetch = (url, opts) =>
    new Promise((resolve, reject) => {
      opts.signal.addEventListener('abort', () => {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        reject(err);
      });
    });

  const callerController = new AbortController();
  setTimeout(() => callerController.abort(), 10);
  await assert.rejects(
    () => request('/expenses', { signal: callerController.signal }, 5000),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.match(err.message, /cancelled/);
      return true;
    }
  );
});
