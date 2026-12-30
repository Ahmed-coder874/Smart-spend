import { Search, X, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { CATEGORIES, SORT_OPTIONS } from '../../constants';
import { formatCurrency } from '../../utils/formatters';
import { hasActiveFilters } from '../../utils/expenseFilters';

/**
 * Search (title or description), category/date filter and sorting toolbar
 * for the Expense Management view.
 */
export default function FilterBar({
  filters,
  onFilterChange,
  onReset,
  resultCount,
  totalCount,
  filteredTotal,
}) {
  const { search, category, date, sort } = filters;
  const anyActive = hasActiveFilters(filters);

  return (
    <div className="card filter-card">
      <div className="filter-header">
        <div className="card-title-group">
          <span className="card-header-icon blue" aria-hidden="true">
            <SlidersHorizontal size={17} />
          </span>
          <div>
            <h3 className="filter-title">Search &amp; Filters</h3>
            <p className="filter-subtitle">Find transactions by keyword, category or date</p>
          </div>
        </div>
        <button
          type="button"
          className="btn-text-reset"
          onClick={onReset}
          disabled={!anyActive}
        >
          <RotateCcw size={14} />
          Reset filters
        </button>
      </div>

      <div className="filters-grid">
        {/* Search by title or description */}
        <div className="filter-field search-field">
          <label htmlFor="filter-search" className="filter-label">
            Search title or description
          </label>
          <div className="search-input-wrap">
            <Search size={17} className="search-leading-icon" aria-hidden="true" />
            <input
              id="filter-search"
              type="text"
              className="form-input search-input"
              placeholder="Search title or description..."
              value={search}
              onChange={(e) => onFilterChange('search', e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => onFilterChange('search', '')}
                aria-label="Clear search text"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Category filter */}
        <div className="filter-field">
          <label htmlFor="filter-category" className="filter-label">
            Category
          </label>
          <select
            id="filter-category"
            className="form-select"
            value={category}
            onChange={(e) => onFilterChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Date filter */}
        <div className="filter-field">
          <label htmlFor="filter-date" className="filter-label">
            Date
          </label>
          <input
            id="filter-date"
            type="date"
            className="form-input"
            value={date}
            onChange={(e) => onFilterChange('date', e.target.value)}
          />
        </div>

        {/* Sort */}
        <div className="filter-field">
          <label htmlFor="filter-sort" className="filter-label">
            Sort by
          </label>
          <select
            id="filter-sort"
            className="form-select"
            value={sort}
            onChange={(e) => onFilterChange('sort', e.target.value)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="filter-summary-bar">
        <p className="filter-count-text">
          Showing <strong>{resultCount}</strong> of <strong>{totalCount}</strong>{' '}
          {totalCount === 1 ? 'expense' : 'expenses'}
          {search.trim() && (
            <span className="active-filter-chip">
              Search: {search.trim()}
              <button
                type="button"
                onClick={() => onFilterChange('search', '')}
                aria-label="Remove search filter"
              >
                <X size={12} />
              </button>
            </span>
          )}
          {date && (
            <span className="active-filter-chip">
              Date: {date}
              <button
                type="button"
                onClick={() => onFilterChange('date', '')}
                aria-label="Remove date filter"
              >
                <X size={12} />
              </button>
            </span>
          )}
          {category && (
            <span className="active-filter-chip">
              {category}
              <button
                type="button"
                onClick={() => onFilterChange('category', '')}
                aria-label="Remove category filter"
              >
                <X size={12} />
              </button>
            </span>
          )}
        </p>
        <p className="filter-total-text">
          Filtered total: <strong>{formatCurrency(filteredTotal)}</strong>
        </p>
      </div>
    </div>
  );
}
