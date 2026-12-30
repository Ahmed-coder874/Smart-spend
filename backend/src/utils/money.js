/**
 * Currency math helpers for exact two-decimal (rupee/paise) amounts.
 * Centralized so validation, persistence and analytics round money identically.
 */

// Matches plain non-negative decimal numbers with at most 2 decimal places
// (rejects hex "0x10", scientific notation "1e3", Infinity, NaN, and 0.004).
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

/**
 * Rounds a number to 2 decimal places with floating-point epsilon compensation.
 * Without this, Math.round(1.005 * 100) / 100 returns 1 instead of 1.01 because
 * 1.005 * 100 evaluates to 100.49999999999999 in IEEE-754.
 */
function roundCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  const scaled = num * 100;
  const compensation = Math.sign(scaled) * Number.EPSILON * Math.abs(scaled) * 2;
  return Math.round(scaled + compensation) / 100;
}

/**
 * Sums expense amounts exactly in integer paise and converts back to rupees,
 * eliminating accumulated float drift (e.g., 0.1 + 0.2 = 0.30000000000000004).
 */
function sumAmounts(amounts) {
  const totalPaise = amounts.reduce((sum, value) => {
    const num = Number(value);
    return Number.isFinite(num) ? sum + Math.round(num * 100) : sum;
  }, 0);
  return totalPaise / 100;
}

module.exports = { AMOUNT_PATTERN, roundCurrency, sumAmounts };
