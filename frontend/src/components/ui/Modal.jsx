import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible modal dialog:
 * - Closes on Escape key or backdrop click when `dismissible` is true
 * - Blocks Escape / backdrop / close-button dismissal while `dismissible` is false
 *   (e.g. while an API save or delete request is in flight — prevents losing error feedback)
 * - Locks background page scrolling while open
 * - Moves focus into the dialog on open and restores it on close
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  children,
  maxWidth = '540px',
  dismissible = true,
}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);
  const titleId = useId();

  // Keep refs fresh on every render without re-binding the global keydown listener
  onCloseRef.current = onClose;
  dismissibleRef.current = dismissible;

  useEffect(() => {
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the primary input field first, falling back to the first interactive control
    const timer = window.setTimeout(() => {
      const preferredInput = dialogRef.current?.querySelector(
        '#expense-amount, .modal-body input[type="text"], .modal-body select, .modal-body textarea'
      );
      const fallback = dialogRef.current?.querySelector(
        'input, select, textarea, button:not(.modal-close-btn)'
      );
      (preferredInput || fallback || dialogRef.current)?.focus?.();
    }, 40);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (dismissibleRef.current) onCloseRef.current?.();
        return;
      }
      // Simple focus trap inside the modal
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (dismissibleRef.current && e.target === e.currentTarget) {
          onCloseRef.current?.();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal-panel"
        style={{ maxWidth }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="modal-accent-bar" aria-hidden="true" />
        <div className="modal-header">
          <div className="modal-header-main">
            {Icon && (
              <span className="modal-icon-badge" aria-hidden="true">
                <Icon size={20} strokeWidth={2.2} />
              </span>
            )}
            <div>
              <h2 id={titleId} className="modal-title">
                {title}
              </h2>
              {subtitle && <p className="modal-subtitle">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            className="icon-btn modal-close-btn"
            onClick={() => {
              if (dismissibleRef.current) onCloseRef.current?.();
            }}
            disabled={!dismissible}
            aria-label="Close dialog"
            title={dismissible ? 'Close dialog' : 'Please wait — saving in progress'}
          >
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
