import { useState } from 'react';
import { AlertCircle, Loader2, Check, CalendarDays, Plus, Save } from 'lucide-react';
import { CATEGORIES, LIMITS } from '../../constants';
import { getTodayISO, getRelativeDateISO } from '../../utils/formatters';
import { validateExpenseForm } from '../../utils/validation';

/**
 * Reusable Add / Edit expense form with client-side and server-side validation handling.
 * Features a hero amount input, visual 3x3 category radio tiles and quick date chips.
 * `submitting` is owned by App so closing/reopening the modal mid-request can never lose an error.
 */
export default function ExpenseForm({ initialExpense = null, onSubmit, onCancel, submitting = false }) {
  const isEditing = Boolean(initialExpense);

  const [values, setValues] = useState({
    title: initialExpense?.title || '',
    amount:
      initialExpense?.amount !== undefined && initialExpense?.amount !== null
        ? String(initialExpense.amount)
        : '',
    category: initialExpense?.category || '',
    date: initialExpense?.date || getTodayISO(),
    description: initialExpense?.description || '',
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitError, setSubmitError] = useState('');

  const todayISO = getTodayISO();
  const yesterdayISO = getRelativeDateISO(-1);

  const updateField = (field, value) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    // Live-clear or update validation errors once a field has been interacted with
    if (touched[field] || errors[field]) {
      const nextErrors = validateExpenseForm(nextValues);
      setErrors((prev) => ({
        ...prev,
        [field]: nextErrors[field],
      }));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrors = validateExpenseForm(values);
    setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return; // Ignore duplicate submits while a save is in flight

    setSubmitError('');

    const validationErrors = validateExpenseForm(values);
    setErrors(validationErrors);
    setTouched({
      title: true,
      amount: true,
      category: true,
      date: true,
      description: true,
    });

    if (Object.keys(validationErrors).length > 0) {
      // Focus first invalid input for fast correction
      const firstKey = ['amount', 'title', 'category', 'date', 'description'].find(
        (k) => validationErrors[k]
      );
      if (firstKey === 'category') {
        document.querySelector('input[name="category"]')?.focus();
      } else if (firstKey) {
        document.getElementById(`expense-${firstKey}`)?.focus();
      }
      return;
    }

    try {
      const payload = {
        title: values.title.trim(),
        amount: Number(values.amount),
        category: values.category,
        date: values.date,
        description: values.description.trim(),
      };
      await onSubmit(payload);
      // Parent closes the modal on success — no state reset needed here
    } catch (err) {
      // Surface backend field-level errors alongside client ones
      if (err?.errors && typeof err.errors === 'object') {
        setErrors((prev) => ({ ...prev, ...err.errors }));
      }
      setSubmitError(err?.message || 'Could not save expense. Please try again.');
    }
  };

  const titleOver = values.title.length > LIMITS.TITLE_MAX;
  const descriptionOver = values.description.length > LIMITS.DESCRIPTION_MAX;

  return (
    <form className="expense-form" onSubmit={handleSubmit} noValidate>
      {submitError && (
        <div className="form-alert form-alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{submitError}</span>
        </div>
      )}

      {/* Hero Amount Input */}
      <div className={`amount-hero ${errors.amount ? 'amount-hero-error' : ''}`}>
        <label htmlFor="expense-amount" className="amount-hero-label">
          Expense Amount <span className="required-star">*</span>
        </label>
        <div className="amount-hero-input-row">
          <span className="amount-hero-currency" aria-hidden="true">
            ₹
          </span>
          <input
            id="expense-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            className="amount-hero-input"
            placeholder="0.00"
            value={values.amount}
            onChange={(e) => updateField('amount', e.target.value)}
            onBlur={() => handleBlur('amount')}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={errors.amount ? 'amount-error' : undefined}
          />
          <span className="amount-hero-badge">INR</span>
        </div>
        {errors.amount ? (
          <p className="field-error" id="amount-error">
            <AlertCircle size={13} /> {errors.amount}
          </p>
        ) : (
          <p className="amount-hero-hint">Enter the exact amount you spent (min ₹0.01, up to 2 decimals)</p>
        )}
      </div>

      {/* Title */}
      <div className="form-group">
        <div className="label-row">
          <label htmlFor="expense-title" className="form-label">
            Expense Title <span className="required-star">*</span>
          </label>
          <span className={`char-counter ${titleOver ? 'char-counter-over' : ''}`}>
            {values.title.length}/{LIMITS.TITLE_MAX}
          </span>
        </div>
        <input
          id="expense-title"
          type="text"
          className={`form-input ${errors.title ? 'input-error' : ''}`}
          placeholder="e.g., Grocery shopping, Monthly rent, Metro pass"
          value={values.title}
          maxLength={LIMITS.TITLE_MAX + 20}
          onChange={(e) => updateField('title', e.target.value)}
          onBlur={() => handleBlur('title')}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'title-error' : undefined}
        />
        {errors.title && (
          <p className="field-error" id="title-error">
            <AlertCircle size={13} /> {errors.title}
          </p>
        )}
      </div>

      {/* Category 3x3 Radio Tile Picker */}
      <div className="form-group">
        <div className="label-row">
          <span className="form-label" id="category-group-label">
            Category <span className="required-star">*</span>
          </span>
          {values.category && (
            <span className="selected-category-hint">Selected: {values.category}</span>
          )}
        </div>
        <div
          className={`category-grid ${errors.category ? 'category-grid-error' : ''}`}
          role="radiogroup"
          aria-labelledby="category-group-label"
          aria-describedby={errors.category ? 'category-error' : undefined}
          aria-invalid={Boolean(errors.category)}
        >
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = values.category === cat.name;
            return (
              <label
                key={cat.name}
                className={`category-tile ${isSelected ? 'selected' : ''}`}
                style={{ '--cat-color': cat.color, '--cat-bg': cat.bg }}
              >
                <input
                  type="radio"
                  name="category"
                  value={cat.name}
                  checked={isSelected}
                  onChange={() => updateField('category', cat.name)}
                  onBlur={() => handleBlur('category')}
                  className="category-tile-input"
                  aria-label={cat.name}
                />
                <span className="category-tile-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={2.1} />
                </span>
                <span className="category-tile-name">{cat.name}</span>
                {isSelected && (
                  <span className="category-tile-check" aria-hidden="true">
                    <Check size={10} strokeWidth={3.5} />
                  </span>
                )}
              </label>
            );
          })}
        </div>
        {errors.category && (
          <p className="field-error" id="category-error">
            <AlertCircle size={13} /> {errors.category}
          </p>
        )}
      </div>

      {/* Date with Quick Chips */}
      <div className="form-group">
        <div className="date-label-row">
          <label htmlFor="expense-date" className="form-label">
            <CalendarDays size={15} className="label-inline-icon" aria-hidden="true" />
            Date <span className="required-star">*</span>
          </label>
          <div className="quick-date-chips" role="group" aria-label="Quick date selection">
            <button
              type="button"
              className={`date-chip ${values.date === todayISO ? 'active' : ''}`}
              onClick={() => updateField('date', todayISO)}
              disabled={submitting}
            >
              Today
            </button>
            <button
              type="button"
              className={`date-chip ${values.date === yesterdayISO ? 'active' : ''}`}
              onClick={() => updateField('date', yesterdayISO)}
              disabled={submitting}
            >
              Yesterday
            </button>
          </div>
        </div>
        <input
          id="expense-date"
          type="date"
          className={`form-input ${errors.date ? 'input-error' : ''}`}
          value={values.date}
          onChange={(e) => updateField('date', e.target.value)}
          onBlur={() => handleBlur('date')}
          aria-invalid={Boolean(errors.date)}
          aria-describedby={errors.date ? 'date-error' : undefined}
        />
        {errors.date && (
          <p className="field-error" id="date-error">
            <AlertCircle size={13} /> {errors.date}
          </p>
        )}
      </div>

      {/* Description */}
      <div className="form-group">
        <div className="label-row">
          <label htmlFor="expense-description" className="form-label">
            Description <span className="label-optional">(optional)</span>
          </label>
          <span className={`char-counter ${descriptionOver ? 'char-counter-over' : ''}`}>
            {values.description.length}/{LIMITS.DESCRIPTION_MAX}
          </span>
        </div>
        <textarea
          id="expense-description"
          rows="2"
          className={`form-textarea ${errors.description ? 'input-error' : ''}`}
          placeholder="Add a short note about this expense..."
          value={values.description}
          onChange={(e) => updateField('description', e.target.value)}
          onBlur={() => handleBlur('description')}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'description-error' : undefined}
        />
        {errors.description && (
          <p className="field-error" id="description-error">
            <AlertCircle size={13} /> {errors.description}
          </p>
        )}
      </div>

      <div className="modal-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={17} className="spin" />
              {isEditing ? 'Saving changes...' : 'Adding expense...'}
            </>
          ) : isEditing ? (
            <>
              <Save size={16} /> Save Changes
            </>
          ) : (
            <>
              <Plus size={18} strokeWidth={2.5} /> Add Expense
            </>
          )}
        </button>
      </div>
    </form>
  );
}
