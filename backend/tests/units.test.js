const { test } = require('node:test');
const assert = require('node:assert/strict');

const { AMOUNT_PATTERN, roundCurrency, sumAmounts } = require('../src/utils/money');
const { validateExpensePayload, isValidISODate } = require('../src/validation');
const { computeAnalyticsSummary, sortByNewest } = require('../src/analytics');
const { queryExpenses, compareNewestFirst } = require('../src/services/expenseQueryService');

test('money.roundCurrency compensates IEEE-754 epsilon correctly', () => {
  assert.equal(roundCurrency(1.005), 1.01);
  assert.equal(roundCurrency(2.675), 2.68);
  assert.equal(roundCurrency(1.004), 1);
  assert.equal(roundCurrency(0.1 + 0.2), 0.3);
  assert.equal(roundCurrency(0), 0);
  assert.equal(roundCurrency(NaN), 0);
});

test('money.sumAmounts sums in integer paise without float drift', () => {
  assert.equal(sumAmounts([0.1, 0.2]), 0.3);
  assert.equal(sumAmounts([1.1, 2.2, 3.3]), 6.6);
  assert.equal(sumAmounts([]), 0);
  assert.equal(sumAmounts([100.01, 100.02, 100.03]), 300.06);
});

test('money.AMOUNT_PATTERN matches only plain non-negative decimals with 0-2 decimal places', () => {
  for (const ok of ['0', '1', '0.01', '12.5', '250.50', '10000000']) {
    assert.ok(AMOUNT_PATTERN.test(ok), `${ok} should match`);
  }
  for (const bad of ['', '0.004', '12.345', '-1', '0x10', '1e3', '.5', ' 1 ', 'abc', 'Infinity']) {
    assert.ok(!AMOUNT_PATTERN.test(bad), `${bad} should not match`);
  }
});

test('validation.isValidISODate checks real calendar dates and strict YYYY-MM-DD format', () => {
  assert.equal(isValidISODate('2026-12-15'), true);
  assert.equal(isValidISODate('2024-02-29'), true); // leap year
  assert.equal(isValidISODate('2026-02-29'), false); // non-leap year
  assert.equal(isValidISODate('2026-02-30'), false);
  assert.equal(isValidISODate('2026-1-5'), false);
  assert.equal(isValidISODate('15-12-2026'), false);
  assert.equal(isValidISODate(''), false);
  assert.equal(isValidISODate(null), false);
});

test('analytics.computeAnalyticsSummary returns accurate averages, sums & percentages', () => {
  const now = new Date();
  const curKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const items = [
    { id: '1', title: 'A', amount: 1.0, category: 'Food', date: `${curKey}-01`, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: '2', title: 'B', amount: 1.01, category: 'Food', date: `${curKey}-02`, createdAt: '2026-01-02T00:00:00.000Z' },
  ];
  const s = computeAnalyticsSummary(items);
  assert.equal(s.transactionCount, 2);
  assert.equal(s.totalExpenses, 2.01);
  assert.equal(s.averageExpense, 1.01, 'Average of 1.00 and 1.01 is 1.005 -> 1.01');
  assert.equal(s.categorySummary.length, 1);
  assert.equal(s.categorySummary[0].category, 'Food');
  assert.equal(s.categorySummary[0].percentage, 100);
  assert.equal(s.categorySummary[0].count, 2);
  assert.equal(s.monthlySummary.length, 6);
  assert.equal(s.monthlySummary[5].total, 2.01);
  assert.equal(s.monthlySummary[5].isCurrentMonth, true);
  assert.deepEqual(s.recentTransactions.map((e) => e.id), ['2', '1']);
  assert.equal(s.topCategory.category, 'Food');
});

test('analytics.computeAnalyticsSummary handles empty list safely', () => {
  const s = computeAnalyticsSummary([]);
  assert.equal(s.totalExpenses, 0);
  assert.equal(s.averageExpense, 0);
  assert.equal(s.categorySummary.length, 0);
  assert.equal(s.topCategory, null);
  assert.equal(s.recentTransactions.length, 0);
});

test('expenseQueryService.queryExpenses filters title+description and keeps deterministic tie-breaks', () => {
  const items = [
    { id: 'a', title: 'Lunch', description: 'Office canteen thali', amount: 150, category: 'Food', date: '2026-12-20', createdAt: '2026-12-20T09:00:00.000Z' },
    { id: 'b', title: 'Snacks', description: 'Evening samosa', amount: 150, category: 'Food', date: '2026-12-20', createdAt: '2026-12-20T11:00:00.000Z' },
    { id: 'c', title: 'Metro', description: 'Lunch-time commute', amount: 60, category: 'Travel', date: '2026-12-21', createdAt: '2026-12-21T08:00:00.000Z' },
  ];

  const descMatch = queryExpenses(items, { search: 'canteen' });
  assert.deepEqual(descMatch.map((e) => e.id), ['a']);

  const combined = queryExpenses(items, { search: 'lunch', category: 'Travel' });
  assert.deepEqual(combined.map((e) => e.id), ['c'], 'Search must apply to title OR description together with category');

  assert.equal(compareNewestFirst(items[1], items[0]) < 0, true);
  const sortedByTitle = queryExpenses(items, { sortBy: 'title', order: 'asc' });
  assert.deepEqual(sortedByTitle.map((e) => e.id), ['a', 'c', 'b'], 'Lunch (a) < Metro (c) < Snacks (b)');

  const sameDateSorted = queryExpenses(items, { sortBy: 'amount', order: 'asc' });
  // amounts 60 (c), 150 (b then a — newest createdAt first regardless of asc direction)
  assert.deepEqual(sameDateSorted.map((e) => e.id), ['c', 'b', 'a']);

  // Input array is not mutated
  assert.deepEqual(items.map((e) => e.id), ['a', 'b', 'c']);
  assert.equal(typeof sortByNewest, 'function');
  assert.equal(validateExpensePayload({}).valid, false);
});
