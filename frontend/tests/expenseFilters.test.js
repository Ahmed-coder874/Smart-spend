import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_FILTERS,
  filterExpenses,
  sortExpenses,
  queryExpenses,
  hasActiveFilters,
  sumExpenses,
  compareNewestFirst,
} from '../src/utils/expenseFilters.js';

const sample = [
  {
    id: '1',
    title: 'Lunch at Cafe',
    description: 'Paneer sandwich and coffee',
    amount: 250,
    category: 'Food',
    date: '2026-12-20',
    createdAt: '2026-12-20T09:00:00.000Z',
  },
  {
    id: '2',
    title: 'Metro Card',
    description: 'Lunchtime commute recharge',
    amount: 150,
    category: 'Travel',
    date: '2026-12-20',
    createdAt: '2026-12-20T11:00:00.000Z',
  },
  {
    id: '3',
    title: 'Snacks',
    description: 'Evening Samosa and chai',
    amount: 150,
    category: 'Food',
    date: '2026-12-21',
    createdAt: '2026-12-21T08:00:00.000Z',
  },
];

test('filterExpenses matches keyword in title OR description case-insensitively', () => {
  assert.deepEqual(filterExpenses(sample, { search: 'cafe' }).map((e) => e.id), ['1']);
  assert.deepEqual(filterExpenses(sample, { search: 'SANDWICH' }).map((e) => e.id), ['1']);
  assert.deepEqual(
    filterExpenses(sample, { search: 'lunch' }).map((e) => e.id).sort(),
    ['1', '2'],
    'Matches "Lunch" in title #1 and "Lunchtime" in description #2'
  );
  assert.deepEqual(filterExpenses(sample, { search: '  SAMOSA  ' }).map((e) => e.id), ['3']);
  assert.equal(filterExpenses(sample, { search: 'nonexistent-xyz' }).length, 0);
});

test('filterExpenses combines search, category and date filters', () => {
  const result = filterExpenses(sample, { search: 'lunch', category: 'Travel', date: '2026-12-20' });
  assert.deepEqual(result.map((e) => e.id), ['2']);

  const byCategory = filterExpenses(sample, { category: 'Food' });
  assert.deepEqual(byCategory.map((e) => e.id), ['1', '3']);

  const byDate = filterExpenses(sample, { date: '2026-12-21' });
  assert.deepEqual(byDate.map((e) => e.id), ['3']);
});

test('default sort (date-desc) matches newest-first with createdAt tie-break', () => {
  const sorted = queryExpenses(sample, DEFAULT_FILTERS);
  assert.deepEqual(sorted.map((e) => e.id), ['3', '2', '1']);
  assert.equal(compareNewestFirst(sample[1], sample[0]) < 0, true);
});

test('BUG-04 client parity: equal amounts tie-break newest-first regardless of asc/desc', () => {
  const asc = sortExpenses(sample, 'amount-asc').map((e) => e.id);
  const desc = sortExpenses(sample, 'amount-desc').map((e) => e.id);
  // 150 items are #3 (createdAt Dec 21) and #2 (createdAt Dec 20): both asc & desc put #3 before #2
  assert.deepEqual(asc, ['3', '2', '1']);
  assert.deepEqual(desc, ['1', '3', '2']);
});

test('sortExpenses and filterExpenses never mutate input array', () => {
  const originalOrder = sample.map((e) => e.id);
  sortExpenses(sample, 'amount-asc');
  queryExpenses(sample, { search: 'a', sort: 'amount-desc' });
  assert.deepEqual(sample.map((e) => e.id), originalOrder);
});

test('hasActiveFilters detects non-default filters including trimmed search', () => {
  assert.equal(hasActiveFilters(DEFAULT_FILTERS), false);
  assert.equal(hasActiveFilters({ ...DEFAULT_FILTERS, search: '   ' }), false);
  assert.equal(hasActiveFilters({ ...DEFAULT_FILTERS, search: 'rent' }), true);
  assert.equal(hasActiveFilters({ ...DEFAULT_FILTERS, category: 'Food' }), true);
  assert.equal(hasActiveFilters({ ...DEFAULT_FILTERS, date: '2026-12-01' }), true);
  assert.equal(hasActiveFilters({ ...DEFAULT_FILTERS, sort: 'amount-asc' }), true);
});

test('sumExpenses sums in integer paise without floating point drift', () => {
  assert.equal(sumExpenses([{ amount: 0.1 }, { amount: 0.2 }]), 0.3);
  assert.equal(sumExpenses([]), 0);
});
