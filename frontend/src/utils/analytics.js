import { roundCurrency, sumAmounts, toPaise } from './money.js';

/**
 * Pure analytics helpers extracted from Dashboard and Analytics components so
 * monthly series, range totals/averages and month-over-month trends are computed
 * consistently in integer paise and can be unit-tested without React.
 */

/**
 * Builds `monthsCount` trailing months of summary data from raw expenses.
 * Buckets are ordered oldest -> newest and include empty months with zero totals.
 */
export function buildMonthlySeries(expenses, monthsCount, referenceDate = new Date()) {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const buckets = [];
  const byKey = new Map();

  for (let offset = monthsCount - 1; offset >= 0; offset--) {
    const d = new Date(year, month - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = {
      month: key,
      label: d.toLocaleString('en-US', { month: 'short' }),
      fullLabel: d.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
      totalPaise: 0,
      count: 0,
      isCurrentMonth: offset === 0,
    };
    buckets.push(bucket);
    byKey.set(key, bucket);
  }

  for (const expense of expenses) {
    if (typeof expense.date !== 'string') continue;
    const bucket = byKey.get(expense.date.slice(0, 7));
    if (bucket) {
      bucket.totalPaise += toPaise(expense.amount);
      bucket.count += 1;
    }
  }

  return buckets.map(({ totalPaise, ...rest }) => ({
    ...rest,
    total: totalPaise / 100,
  }));
}

/**
 * Computes range total, monthly average and peak month for a monthly series.
 */
export function computeRangeStats(monthlyData = []) {
  const rangeTotal = sumAmounts(monthlyData.map((m) => m.total));
  const rangeAvg = monthlyData.length > 0 ? roundCurrency(rangeTotal / monthlyData.length) : 0;
  const highestMonth = monthlyData.reduce(
    (best, m) => (!best || m.total > best.total ? m : best),
    null
  );
  const maxMonthTotal = monthlyData.reduce((max, m) => Math.max(max, m.total), 1);

  return { rangeTotal, rangeAvg, highestMonth, maxMonthTotal };
}

/**
 * Month-over-month change (percentage + direction), or null when previous month is 0.
 */
export function computeMonthTrend(currentMonthExpenses, previousMonthExpenses) {
  if (!(previousMonthExpenses > 0)) return null;
  const changePct = ((currentMonthExpenses - previousMonthExpenses) / previousMonthExpenses) * 100;
  return {
    pct: Math.abs(changePct).toFixed(1),
    direction: changePct >= 0 ? 'up' : 'down',
  };
}
