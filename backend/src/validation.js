const { CATEGORIES, LIMITS } = require('./constants');
const { AMOUNT_PATTERN } = require('./utils/money');

/**
 * Checks whether a string is a real calendar date formatted as YYYY-MM-DD.
 * Rejects impossible dates like 2026-02-30 or non-padded values like 2026-1-5.
 */
function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validates and sanitizes expense payload.
 * Returns { valid: boolean, errors: { field: message }, value: sanitizedObject }
 */
function validateExpensePayload(body) {
  const errors = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      valid: false,
      errors: { body: 'Request body must be a valid JSON object.' },
      value: null,
    };
  }

  // 1. Title — required non-empty string, max 100 chars
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    errors.title = 'Title is required and cannot be empty.';
  } else if (title.length > LIMITS.TITLE_MAX) {
    errors.title = `Title must be at most ${LIMITS.TITLE_MAX} characters.`;
  }

  // 2. Amount — required plain decimal (min ₹0.01, at most 2 decimal places, max cap).
  //    Order of checks preserves intuitive messages for negatives & non-numbers while
  //    rejecting sub-paise values (0.004) and non-decimal strings ('0x10', '1e3').
  let amount = null;
  if (
    body.amount === undefined ||
    body.amount === null ||
    (typeof body.amount === 'string' && body.amount.trim() === '')
  ) {
    errors.amount = 'Amount is required.';
  } else if (typeof body.amount === 'boolean' || Array.isArray(body.amount) || typeof body.amount === 'object') {
    errors.amount = 'Amount must be a valid positive number.';
  } else if (typeof body.amount !== 'string' && typeof body.amount !== 'number') {
    errors.amount = 'Amount must be a valid number.';
  } else {
    const rawText = String(body.amount).trim();
    const parsed = Number(rawText);

    if (!Number.isFinite(parsed)) {
      errors.amount = 'Amount must be a valid number.';
    } else if (parsed <= 0) {
      errors.amount = 'Amount must be greater than zero.';
    } else if (!AMOUNT_PATTERN.test(rawText)) {
      errors.amount =
        'Amount must be a plain decimal number with at most 2 decimal places (min 0.01, e.g., 250 or 250.50).';
    } else if (parsed > LIMITS.AMOUNT_MAX) {
      errors.amount = `Amount cannot exceed ${LIMITS.AMOUNT_MAX.toLocaleString('en-IN')}.`;
    } else {
      amount = parsed;
    }
  }

  // 3. Category — required and must belong to the fixed category list
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  if (!category) {
    errors.category = 'Category is required.';
  } else if (!CATEGORIES.includes(category)) {
    errors.category = `Category must be one of: ${CATEGORIES.join(', ')}.`;
  }

  // 4. Date — required YYYY-MM-DD real date
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  if (!date) {
    errors.date = 'Date is required.';
  } else if (!isValidISODate(date)) {
    errors.date = 'Date must be a valid calendar date in YYYY-MM-DD format.';
  }

  // 5. Description — optional string, max 300 chars
  let description = '';
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== 'string') {
      errors.description = 'Description must be a text string.';
    } else {
      description = body.description.trim();
      if (description.length > LIMITS.DESCRIPTION_MAX) {
        errors.description = `Description must be at most ${LIMITS.DESCRIPTION_MAX} characters.`;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { title, amount, category, date, description },
  };
}

module.exports = { validateExpensePayload, isValidISODate };
