import { CATEGORY_NAMES, LIMITS } from '../constants.js';
import { AMOUNT_PATTERN } from './money.js';

/**
 * Checks whether a string is a real calendar date formatted as YYYY-MM-DD.
 * Rejects impossible dates like 2026-02-30 or non-padded values like 2026-1-5.
 */
export function isRealISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validates the expense form values and returns a map of { field: errorMessage }.
 * Mirrors backend validation rules so errors appear instantly before making a request:
 * - Amount must be a plain decimal (min ₹0.01, at most 2 decimal places, max AMOUNT_MAX).
 * - Hex strings ("0x10"), scientific notation ("1e3") and >2 decimals (0.004, 12.345) are rejected.
 */
export function validateExpenseForm(values) {
  const errors = {};

  const title = typeof values.title === 'string' ? values.title.trim() : '';
  if (!title) {
    errors.title = 'Please enter an expense title.';
  } else if (title.length > LIMITS.TITLE_MAX) {
    errors.title = `Title must be ${LIMITS.TITLE_MAX} characters or fewer.`;
  }

  const rawAmount = values.amount;
  if (
    rawAmount === '' ||
    rawAmount === null ||
    rawAmount === undefined ||
    (typeof rawAmount === 'string' && rawAmount.trim() === '')
  ) {
    errors.amount = 'Please enter an amount.';
  } else if (
    typeof rawAmount === 'boolean' ||
    Array.isArray(rawAmount) ||
    typeof rawAmount === 'object'
  ) {
    errors.amount = 'Amount must be a valid number.';
  } else {
    const rawText = String(rawAmount).trim();
    const num = Number(rawText);
    if (!Number.isFinite(num)) {
      errors.amount = 'Amount must be a valid number.';
    } else if (num <= 0) {
      errors.amount = 'Amount must be greater than zero.';
    } else if (!AMOUNT_PATTERN.test(rawText)) {
      errors.amount =
        'Amount must be a plain decimal number with at most 2 decimal places (e.g., 250 or 250.50).';
    } else if (num > LIMITS.AMOUNT_MAX) {
      errors.amount = 'Amount is too large. Maximum allowed is ₹1,00,00,000.';
    }
  }

  if (!values.category) {
    errors.category = 'Please select a category.';
  } else if (!CATEGORY_NAMES.includes(values.category)) {
    errors.category = 'Please choose a valid category from the list.';
  }

  const date = typeof values.date === 'string' ? values.date.trim() : '';
  if (!date) {
    errors.date = 'Please select a date.';
  } else if (!isRealISODate(date)) {
    errors.date = 'Please choose a valid calendar date.';
  }

  const description = values.description ?? '';
  if (typeof description !== 'string') {
    errors.description = 'Description must be text.';
  } else if (description.length > LIMITS.DESCRIPTION_MAX) {
    errors.description = `Description must be ${LIMITS.DESCRIPTION_MAX} characters or fewer.`;
  }

  return errors;
}
