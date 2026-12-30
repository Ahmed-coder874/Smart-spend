const { CATEGORIES } = require('./constants');
const { roundCurrency } = require('./utils/money');
const { sortByNewest } = require('./services/expenseQueryService');

const toPaise = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
};

/**
 * Computes all dashboard and analytics aggregates in one place so the API summary
 * and client views stay mathematically consistent.
 * All money sums accumulate in integer paise and are converted to rupees once,
 * eliminating IEEE-754 float drift; averages use epsilon-safe roundCurrency().
 */
function computeAnalyticsSummary(expenses) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed
  const currentMonthKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;

  const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;

  // Pre-build the 6-month trend buckets (oldest -> newest) for single-pass aggregation
  const monthlyBuckets = [];
  const monthlyByKey = new Map();
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(currentYear, currentMonth - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = {
      month: key,
      label: d.toLocaleString('en-US', { month: 'short' }),
      fullLabel: d.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
      totalPaise: 0,
      count: 0,
      isCurrentMonth: offset === 0,
    };
    monthlyBuckets.push(bucket);
    monthlyByKey.set(key, bucket);
  }

  const categoryTotals = new Map();
  let totalPaise = 0;
  let currentMonthPaise = 0;
  let currentMonthTransactions = 0;
  let previousMonthPaise = 0;
  const transactionCount = expenses.length;

  for (const e of expenses) {
    const paise = toPaise(e.amount);
    totalPaise += paise;

    const cat = e.category;
    const entry = categoryTotals.get(cat) || { totalPaise: 0, count: 0 };
    entry.totalPaise += paise;
    entry.count += 1;
    categoryTotals.set(cat, entry);

    if (typeof e.date === 'string') {
      if (e.date.startsWith(currentMonthKey)) {
        currentMonthPaise += paise;
        currentMonthTransactions += 1;
      } else if (e.date.startsWith(prevMonthKey)) {
        previousMonthPaise += paise;
      }

      const monthBucket = monthlyByKey.get(e.date.slice(0, 7));
      if (monthBucket) {
        monthBucket.totalPaise += paise;
        monthBucket.count += 1;
      }
    }
  }

  const totalExpenses = totalPaise / 100;
  const currentMonthExpenses = currentMonthPaise / 100;
  const previousMonthExpenses = previousMonthPaise / 100;
  const averageExpense = transactionCount > 0 ? roundCurrency(totalExpenses / transactionCount) : 0;

  // Category-wise summary (only known categories with spend, sorted by total descending).
  // Compute percentage directly from paise ratios (avoids round-then-divide rounding skew).
  const categorySummary = CATEGORIES.map((category) => {
    const entry = categoryTotals.get(category);
    const catPaise = entry ? entry.totalPaise : 0;
    return {
      category,
      total: catPaise / 100,
      count: entry ? entry.count : 0,
      percentage: totalPaise > 0 ? Math.round((catPaise / totalPaise) * 10000) / 100 : 0,
    };
  })
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  const topCategory = categorySummary.length > 0 ? categorySummary[0] : null;

  const monthlySummary = monthlyBuckets.map(({ totalPaise: monthPaise, ...rest }) => ({
    ...rest,
    total: monthPaise / 100,
  }));

  const recentTransactions = sortByNewest(expenses).slice(0, 5);

  return {
    totalExpenses,
    currentMonthExpenses,
    previousMonthExpenses,
    currentMonthTransactions,
    transactionCount,
    averageExpense,
    categorySummary,
    monthlySummary,
    topCategory,
    recentTransactions,
    generatedAt: now.toISOString(),
  };
}

module.exports = { computeAnalyticsSummary, sortByNewest };
