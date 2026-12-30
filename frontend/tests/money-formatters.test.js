import { test } from 'node:test';
import assert from 'node:assert/strict';

import { AMOUNT_PATTERN, roundCurrency, sumAmounts, toPaise } from '../src/utils/money.js';
import {
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  getTodayISO,
  getRelativeDateISO,
} from '../src/utils/formatters.js';

test('roundCurrency compensates IEEE-754 epsilon', () => {
  assert.equal(roundCurrency(1.005), 1.01);
  assert.equal(roundCurrency(2.675), 2.68);
  assert.equal(roundCurrency(1.004), 1);
  assert.equal(roundCurrency(NaN), 0);
});

test('sumAmounts and toPaise work in integer paise', () => {
  assert.equal(sumAmounts([0.1, 0.2]), 0.3);
  assert.equal(sumAmounts(['10.10', '20.20']), 30.3);
  assert.equal(toPaise('250.50'), 25050);
});

test('AMOUNT_PATTERN accepts plain decimals with up to 2 places only', () => {
  for (const ok of ['0', '0.01', '250', '250.50']) assert.ok(AMOUNT_PATTERN.test(ok));
  for (const bad of ['0.004', '12.345', '0x10', '1e3', '.5', '-1']) {
    assert.equal(AMOUNT_PATTERN.test(bad), false);
  }
});

test('formatCurrency formats INR amounts and handles invalid numbers safely', () => {
  assert.equal(formatCurrency(0), '₹0');
  assert.match(formatCurrency(14500), /14,500/);
  assert.ok(formatCurrency(450.5).startsWith('₹'));
  assert.equal(formatCurrency(NaN), '₹0');
  assert.ok(formatCompactCurrency(15000).startsWith('₹'));
});

test('date formatters produce YYYY-MM-DD and readable labels', () => {
  assert.match(getTodayISO(), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(getRelativeDateISO(-1), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(formatDate('2026-12-15'), '15 Dec 2026');
  assert.equal(formatDate(''), '—');
});
