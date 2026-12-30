import { useMemo, useState } from 'react';
import FilterBar from './FilterBar';
import ExpenseTable from './ExpenseTable';
import { DEFAULT_FILTERS, queryExpenses, sumExpenses } from '../../utils/expenseFilters';

/**
 * Expense Management view — lists all expenses with instant client-side
 * search, category/date filtering and sorting (data stays synced with the API).
 */
export default function ExpensesView({ expenses, onAddClick, onEdit, onDelete }) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => setFilters(DEFAULT_FILTERS);

  const filteredExpenses = useMemo(
    () => queryExpenses(expenses, filters),
    [expenses, filters]
  );

  const filteredTotal = useMemo(
    () => sumExpenses(filteredExpenses),
    [filteredExpenses]
  );

  return (
    <div className="page-stack">
      <FilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleReset}
        resultCount={filteredExpenses.length}
        totalCount={expenses.length}
        filteredTotal={filteredTotal}
      />

      <ExpenseTable
        expenses={filteredExpenses}
        totalCount={expenses.length}
        sort={filters.sort}
        onSortChange={(sort) => handleFilterChange('sort', sort)}
        onEdit={onEdit}
        onDelete={onDelete}
        onAddClick={onAddClick}
        onResetFilters={handleReset}
      />
    </div>
  );
}
