import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildMonthlySeries,
  computeRangeStats,
  computeMonthTrend,
} from '../src/utils/analytics.js';

test('buildMonthlySeries builds N chronological month buckets with paise-exact totals', () => {
  const ref = new Date(2026, 11, 15); // Dec 15, 2026
  const expenses = [
    { amount: 0.1, date: '2026-12-01' },
    { amount: 0.2, date: '2026-12-10' },
    { amount: 100, date: '2026-11-05' },
    { amount: 999, date: '2025-12-01' }, // outside 6m window
  ];
  const series = buildMonthlySeries(expenses, 6, ref);
  assert.equal(series.length, 6);
  assert.equal(series[0].month, '2026-07');
  assert.equal(series[5].month, '2026-12');
  assert.equal(series[5].isCurrentMonth, true);
  assert.equal(series[4].isCurrentMonth, false);
  assert.equal(series[5].total, 0.3);
  assert.equal(series[5].count, 2);
  assert.equal(series[4].total, 100);
  assert.equal(series[4].count, 1);
});

test('buildMonthlySeries supports 12-month analytics toggle', () => {
  const ref = new Date(2026, 11, 15);
  const series = buildMonthlySeries(
    [
      { amount: 50, date: '2026-01-10' },
      { amount: 999, date: '2025-12-25' }, // 13th month back — outside 12-month window
    ],
    12,
    ref
  );
  assert.equal(series.length, 12);
  assert.equal(series[0].month, '2026-01');
  assert.equal(series[0].total, 50);
  assert.equal(series[11].month, '2026-12');
  assert.equal(series[11].total, 0);
});

test('computeRangeStats computes total, epsilon-safe average and peak month', () => {
  const series = [
    { month: 'a', total: 1.0 },
    { month: 'b', total: 1.01 },
  ];
  // Only 2 buckets here -> avg of 1.00 & 1.01 is 1.005 -> 1.01
  const stats = computeRangeStats(series);
  assert.equal(stats.rangeTotal, 2.01);
  assert.equal(stats.rangeAvg, 1.01);
  assert.equal(stats.highestMonth.month, 'b');
  assert.equal(stats.maxMonthTotal, 1.01);

  const empty = computeRangeStats([]);
  assert.equal(empty.rangeTotal, 0);
  assert.equal(empty.rangeAvg, 0);
  assert.equal(empty.highestMonth, null);
});

test('computeMonthTrend formats month-over-month percentages and handles zero baseline', () => {
  assert.deepEqual(computeMonthTrend(110, 100), { pct: '10.0', direction: 'up' });
  assert.deepEqual(computeMonthTrend(80, 100), { pct: '20.0', direction: 'down' });
  assert.deepEqual(computeMonthTrend(100, 100), { pct: '0.0', direction: 'up' });
  assert.equal(computeMonthTrend(100, 0), null);
});
