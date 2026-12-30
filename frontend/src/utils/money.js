/**
 * Client-side currency math helpers — mirrors backend/src/utils/money.js.
 * Centralized so validation, filtered totals and analytics round identically.
 */

// Matches plain non-negative decimal numbers with at most 2 decimal places
// (rejects hex "0x10", scientific notation "1e3", Infinity, NaN, and 0.004).
export const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

/**
 * Rounds a number to 2 decimal places with floating-point epsilon compensation.
 * Without this, Math.round(1.005 * 100) / 100 returns 1 instead of 1.01 because
 * 1.005 * 100 evaluates to 100.49999999999999 in IEEE-754.
 */
export function roundCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  const scaled = num * 100;
  const compensation = Math.sign(scaled) * Number.EPSILON * Math.abs(scaled) * 2;
  return Math.round(scaled + compensation) / 100;
}

/**
 * Converts an amount (number or numeric string) to integer paise.
 */
export function toPaise(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

/**
 * Sums expense amounts exactly in integer paise and converts back to rupees,
 * eliminating accumulated float drift (e.g., 0.1 + 0.2 = 0.30000000000000004).
 */
export function sumAmounts(amounts) {
  return amounts.reduce((sum, value) => sum + toPaise(value), 0) / 100;
}
