import { Trash2, Loader2 } from 'lucide-react';
import Modal from './Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';

/**
 * Confirmation dialog shown before deleting an expense to prevent accidental data loss.
 */
export default function ConfirmDialog({ expense, onCancel, onConfirm, isDeleting }) {
  return (
    <Modal
      isOpen={Boolean(expense)}
      onClose={onCancel}
      dismissible={!isDeleting}
      title="Delete expense?"
      subtitle="This action permanently removes the record from storage."
      maxWidth="440px"
    >
      {expense && (
        <>
          <div className="confirm-summary">
            <div>
              <p className="confirm-expense-title">{expense.title}</p>
              <p className="confirm-expense-meta">
                {expense.category} • {formatDate(expense.date)}
              </p>
            </div>
            <strong className="confirm-expense-amount">{formatCurrency(expense.amount)}</strong>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={isDeleting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => onConfirm(expense)}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 size={17} className="spin" /> Deleting...
                </>
              ) : (
                <>
                  <Trash2 size={17} /> Delete Expense
                </>
              )}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
