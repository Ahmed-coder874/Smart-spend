/**
 * Pure query/business logic for listing, filtering and sorting expenses.
 * Kept independent of Express and the file store so it is trivially unit-testable.
 */
const SORT_FIELDS = ['date', 'amount', 'title'];

/**
 * Canonical "newest first" comparator:
 * 1) Expense date descending (YYYY-MM-DD sorts chronologically as strings)
 * 2) createdAt timestamp descending (most recently added record first)
 */
function compareNewestFirst(a, b) {
  const dateCmp = String(a.date || '').localeCompare(String(b.date || ''));
  if (dateCmp !== 0) return -dateCmp;
  return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
}

/**
 * Returns a new array sorted newest-first without mutating the input.
 */
function sortByNewest(expenses) {
  return [...expenses].sort(compareNewestFirst);
}

/**
 * Filters and sorts expenses from query parameters.
 * Supported query params:
 *   search   — case-insensitive keyword matched against title OR description
 *   category — exact category name ("All" or "" means no category filter)
 *   date     — exact YYYY-MM-DD date
 *   sortBy   — 'date' | 'amount' | 'title' (default 'date')
 *   order    — 'asc' | 'desc' (default 'desc')
 *
 * Tie-breaks are always deterministic and direction-independent:
 * date descending, then createdAt descending. This keeps same-day list ordering
 * consistent with analytics recentTransactions.
 */
function queryExpenses(expenses, query = {}) {
  const { search, category, date, sortBy, order } = query;

  const term = typeof search === 'string' ? search.trim().toLowerCase() : '';
  const categoryFilter =
    typeof category === 'string' && category.trim() !== '' && category !== 'All'
      ? category.trim()
      : '';
  const dateFilter = typeof date === 'string' ? date.trim() : '';

  const filtered = expenses.filter((expense) => {
    if (term) {
      const inTitle = String(expense.title || '').toLowerCase().includes(term);
      const inDescription = String(expense.description || '').toLowerCase().includes(term);
      if (!inTitle && !inDescription) return false;
    }
    if (categoryFilter && expense.category !== categoryFilter) return false;
    if (dateFilter && expense.date !== dateFilter) return false;
    return true;
  });

  const field = SORT_FIELDS.includes(sortBy) ? sortBy : 'date';
  const direction = order === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    // Fast path for the default listing matches canonical newest-first order exactly
    if (field === 'date' && direction === -1) {
      return compareNewestFirst(a, b);
    }

    let comparison = 0;
    if (field === 'amount') {
      comparison = Number(a.amount) - Number(b.amount);
    } else {
      comparison = String(a[field] || '').localeCompare(String(b[field] || ''), 'en', {
        sensitivity: 'base',
      });
    }
    if (comparison !== 0) return comparison * direction;

    // Stable, direction-independent tie-breaks
    return compareNewestFirst(a, b);
  });
}

module.exports = { SORT_FIELDS, compareNewestFirst, sortByNewest, queryExpenses };
