import { Pencil, Trash2 } from 'lucide-react';

/**
 * Shared Edit / Delete action buttons used by:
 *  - Dashboard recent transactions table (`variant="icon"`, iconSize 15)
 *  - Transactions desktop table (`variant="icon"`, iconSize 16)
 *  - Transactions mobile cards (`variant="button"`)
 *
 * Eliminates 3 duplicated button blocks while preserving exact class names,
 * aria-labels and tooltips expected by users and automated tests.
 */
export default function ExpenseActions({
  expense,
  onEdit,
  onDelete,
  variant = 'icon',
  iconSize = 16,
  editTitle,
  deleteTitle,
}) {
  if (variant === 'button') {
    return (
      <div className="row-actions">
        <button
          type="button"
          className="btn-outline-sm"
          onClick={() => onEdit(expense)}
          aria-label={`Edit expense ${expense.title}`}
        >
          <Pencil size={14} /> Edit
        </button>
        <button
          type="button"
          className="btn-outline-sm danger"
          onClick={() => onDelete(expense)}
          aria-label={`Delete expense ${expense.title}`}
        >
          <Trash2 size={14} /> Delete
        </button>
      </div>
    );
  }

  return (
    <div className="row-actions">
      <button
        type="button"
        className="icon-btn edit-btn"
        onClick={() => onEdit(expense)}
        title={editTitle || `Edit "${expense.title}"`}
        aria-label={`Edit expense ${expense.title}`}
      >
        <Pencil size={iconSize} />
      </button>
      <button
        type="button"
        className="icon-btn delete-btn"
        onClick={() => onDelete(expense)}
        title={deleteTitle || `Delete "${expense.title}"`}
        aria-label={`Delete expense ${expense.title}`}
      >
        <Trash2 size={iconSize} />
      </button>
    </div>
  );
}
