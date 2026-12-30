import { Plus, SearchX, ReceiptText } from 'lucide-react';

/**
 * Friendly empty state for both "no expenses recorded yet" and "no search results".
 */
export default function EmptyState({
  variant = 'empty',
  title,
  description,
  actionLabel,
  onAction,
}) {
  const isFiltered = variant === 'filtered';

  return (
    <div className="empty-state">
      <div className={`empty-illustration ${isFiltered ? 'filtered' : ''}`}>
        <div className="empty-blob" />
        {isFiltered ? (
          <SearchX size={36} strokeWidth={1.8} />
        ) : (
          <ReceiptText size={38} strokeWidth={1.8} />
        )}
      </div>
      <h3 className="empty-title">
        {title || (isFiltered ? 'No matching expenses' : 'No expenses yet')}
      </h3>
      <p className="empty-description">
        {description ||
          (isFiltered
            ? 'Try adjusting your search keywords or clearing the active filters.'
            : 'Start tracking your spending by adding your very first expense. It only takes a few seconds!')}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" onClick={onAction}>
          {isFiltered ? null : <Plus size={17} />}
          {actionLabel}
        </button>
      )}
    </div>
  );
}
