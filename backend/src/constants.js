/**
 * Shared domain constants for categories and validation limits.
 * Keeping a single source of truth prevents drift between validation and analytics.
 */
const CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Rent',
  'Bills',
  'Entertainment',
  'Healthcare',
  'Education',
  'Others',
];

const LIMITS = {
  TITLE_MAX: 100,
  DESCRIPTION_MAX: 300,
  AMOUNT_MAX: 10000000, // 1 crore — generous upper bound to catch typos/overflow
};

module.exports = { CATEGORIES, LIMITS };
