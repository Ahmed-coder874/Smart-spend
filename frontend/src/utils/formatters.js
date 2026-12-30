import { CURRENCY } from '../constants.js';

const currencyFormatter = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat(CURRENCY.locale, {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/**
 * Formats numbers as INR currency (e.g., ₹1,45,000 or ₹450.50).
 */
export function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return `${CURRENCY.symbol}0`;
  return currencyFormatter.format(num);
}

/**
 * Compact currency format used on chart axes (e.g., ₹15K).
 */
export function formatCompactCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return `${CURRENCY.symbol}0`;
  return `${CURRENCY.symbol}${compactFormatter.format(num)}`;
}

/**
 * Formats YYYY-MM-DD to a readable label like "15 Dec 2026".
 */
export function formatDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Returns today's local date formatted as YYYY-MM-DD for input defaults.
 */
export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns a local YYYY-MM-DD string offset from today (0 = today, -1 = yesterday).
 * Uses local calendar components so it never shifts across time zones.
 */
export function getRelativeDateISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns current month's friendly name, e.g. "December 2026".
 */
export function getCurrentMonthLabel() {
  return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}
