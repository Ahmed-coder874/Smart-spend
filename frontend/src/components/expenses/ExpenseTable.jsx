import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import CategoryBadge from './CategoryBadge';
import CategoryIcon from './CategoryIcon';
import EmptyState from '../ui/EmptyState';
import ExpenseActions from './ExpenseActions';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { sumExpenses } from '../../utils/expenseFilters';

/**
 * Responsive expense list:
 * - Full data table on desktop/tablet (rendered first in DOM)
 * - Clean stacked cards on mobile
 */
export default function ExpenseTable({
  expenses,
  totalCount,
  sort,
  onSortChange,
  onEdit,
  onDelete,
  onAddClick,
  onResetFilters,
}) {
  if (expenses.length === 0) {
    return (
      <div className="card">
        {totalCount === 0 ? (
          <EmptyState
            variant="empty"
            actionLabel="Add Your First Expense"
            onAction={onAddClick}
          />
        ) : (
          <EmptyState
            variant="filtered"
            actionLabel="Clear All Filters"
            onAction={onResetFilters}
          />
        )}
      </div>
    );
  }

  const filteredSum = sumExpenses(expenses);

  const renderSortIcon = (field) => {
    if (!sort.startsWith(field)) return <ArrowUpDown size={14} className="sort-icon idle" />;
    return sort.endsWith('desc') ? (
      <ArrowDown size={14} className="sort-icon active" />
    ) : (
      <ArrowUp size={14} className="sort-icon active" />
    );
  };

  const toggleSort = (field) => {
    if (sort.startsWith(field)) {
      onSortChange(sort.endsWith('desc') ? `${field}-asc` : `${field}-desc`);
    } else {
      onSortChange(`${field}-desc`);
    }
  };

  return (
    <div className="card table-card">
      {/* Desktop / tablet table */}
      <div className="table-responsive">
        <table className="expense-table">
          <thead>
            <tr>
              <th scope="col" className="th-title">
                Expense Details
              </th>
              <th scope="col">Category</th>
              <th scope="col" className="th-sortable">
                <button
                  type="button"
                  className={`th-sort-btn ${sort.startsWith('date') ? 'active' : ''}`}
                  onClick={() => toggleSort('date')}
                >
                  Date {renderSortIcon('date')}
                </button>
              </th>
              <th scope="col" className="th-amount">
                <button
                  type="button"
                  className={`th-sort-btn ${sort.startsWith('amount') ? 'active' : ''}`}
                  onClick={() => toggleSort('amount')}
                >
                  Amount {renderSortIcon('amount')}
                </button>
              </th>
              <th scope="col" className="th-actions">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense) => (
              <tr key={expense.id}>
                <td className="td-title">
                  <div className="td-title-cell">
                    <CategoryIcon category={expense.category} size="sm" />
                    <div className="td-title-text">
                      <span className="expense-name" title={expense.title}>
                        {expense.title}
                      </span>
                      {expense.description && (
                        <span className="expense-desc" title={expense.description}>
                          {expense.description}
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td>
                  <CategoryBadge category={expense.category} />
                </td>
                <td className="td-date">{formatDate(expense.date)}</td>
                <td className="td-amount">{formatCurrency(expense.amount)}</td>
                <td className="td-actions">
                  <ExpenseActions
                    expense={expense}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    variant="icon"
                    iconSize={16}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked cards */}
      <div className="expense-cards-mobile">
        {expenses.map((expense) => (
          <article key={expense.id} className="expense-mobile-card">
            <div className="emc-top">
              <div className="emc-heading">
                <CategoryIcon category={expense.category} />
                <div>
                  <h4 className="emc-title">{expense.title}</h4>
                  <span className="emc-date">{formatDate(expense.date)}</span>
                </div>
              </div>
              <strong className="emc-amount">{formatCurrency(expense.amount)}</strong>
            </div>

            {expense.description && <p className="emc-desc">{expense.description}</p>}

            <div className="emc-bottom">
              <CategoryBadge category={expense.category} />
              <ExpenseActions
                expense={expense}
                onEdit={onEdit}
                onDelete={onDelete}
                variant="button"
              />
            </div>
          </article>
        ))}
      </div>

      <div className="table-footer">
        <span>
          Showing <strong>{expenses.length}</strong> {expenses.length === 1 ? 'record' : 'records'}
        </span>
        <span>
          Total: <strong className="table-footer-total">{formatCurrency(filteredSum)}</strong>
        </span>
      </div>
    </div>
  );
}
