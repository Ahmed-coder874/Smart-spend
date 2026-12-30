import { sumAmounts } from './money.js';

/**
 * Pure client-side filtering, sorting and aggregation for the Expenses view.
 * Extracted from ExpensesView so business logic is unit-testable and consistent
 * with the backend's expenseQueryService (title/description search, stable tie-breaks).
 */

export const DEFAULT_FILTERS = {
  search: '',
  category: '',
  date: '',
  sort: 'date-desc',
};

/**
 * Returns true when any filter differs from the default view state.
 */
export function hasActiveFilters(filters) {
  const current = { ...DEFAULT_FILTERS, ...filters };
  return Boolean(
    current.search.trim() ||
      current.category ||
      current.date ||
      current.sort !== DEFAULT_FILTERS.sort
  );
}

/**
 * Canonical "newest first" comparator (date desc, then createdAt desc).
 */
export function compareNewestFirst(a, b) {
  const dateCmp = String(a.date || '').localeCompare(String(b.date || ''));
  if (dateCmp !== 0) return -dateCmp;
  return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
}

/**
 * Filters expenses by:
 *  - search: case-insensitive substring on title OR description
 *  - category: exact category match
 *  - date: exact YYYY-MM-DD match
 * Does not mutate the input array.
 */
export function filterExpenses(expenses, filters = {}) {
  const { search = '', category = '', date = '' } = filters;
  const term = search.trim().toLowerCase();
  const categoryFilter = category.trim();
  const dateFilter = date.trim();

  return expenses.filter((expense) => {
    if (term) {
      const inTitle = String(expense.title || '').toLowerCase().includes(term);
      const inDescription = String(expense.description || '').toLowerCase().includes(term);
      if (!inTitle && !inDescription) return false;
    }
    if (categoryFilter && expense.category !== categoryFilter) return false;
    if (dateFilter && expense.date !== dateFilter) return false;
    return true;
  });
}

/**
 * Sorts by a "field-direction" sort key ('date-desc', 'date-asc', 'amount-asc', 'amount-desc').
 * Tie-breaks are direction-independent (newest first) so equal amounts never reverse
 * their relative order between ascending and descending sorts.
 */
export function sortExpenses(expenses, sortKey = DEFAULT_FILTERS.sort) {
  const [field, direction] = String(sortKey).split('-');
  const sortField = field === 'amount' ? 'amount' : 'date';
  const directionFactor = direction === 'asc' ? 1 : -1;

  return [...expenses].sort((a, b) => {
    const comparison =
      sortField === 'amount'
        ? Number(a.amount) - Number(b.amount)
        : String(a.date || '').localeCompare(String(b.date || ''));
    if (comparison !== 0) return comparison * directionFactor;
    return compareNewestFirst(a, b);
  });
}

/**
 * Applies both filtering and sorting.
 */
export function queryExpenses(expenses, filters = DEFAULT_FILTERS) {
  const merged = { ...DEFAULT_FILTERS, ...filters };
  return sortExpenses(filterExpenses(expenses, merged), merged.sort);
}

/**
 * Sums an array of expense objects in exact integer paise.
 */
export function sumExpenses(expenses) {
  return sumAmounts(expenses.map((expense) => expense.amount));
}
