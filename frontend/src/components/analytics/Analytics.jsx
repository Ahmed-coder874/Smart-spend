import { useMemo, useState } from 'react';
import { Wallet, CalendarDays, Award, Layers, PieChart, BarChart3 } from 'lucide-react';
import StatCard from '../ui/StatCard';
import CategoryDonutChart from '../charts/CategoryDonutChart';
import MonthlyBarChart from '../charts/MonthlyBarChart';
import CategoryIcon from '../expenses/CategoryIcon';
import { getCategoryMeta } from '../../constants';
import { formatCurrency } from '../../utils/formatters';
import { buildMonthlySeries, computeRangeStats } from '../../utils/analytics';

/**
 * Analytics view — total summary, full category-wise breakdown table + donut, and monthly trend chart.
 */
export default function Analytics({ summary, expenses = [] }) {
  const [range, setRange] = useState(6);

  const monthlyData = useMemo(() => {
    if (range === 6 && Array.isArray(summary?.monthlySummary)) {
      return summary.monthlySummary;
    }
    return buildMonthlySeries(expenses, range);
  }, [range, summary, expenses]);

  if (!summary) return null;

  const { totalExpenses, categorySummary = [], transactionCount, currentMonthExpenses, topCategory } =
    summary;

  const { rangeTotal, rangeAvg, highestMonth, maxMonthTotal } = computeRangeStats(monthlyData);

  return (
    <div className="page-stack">
      {/* Total Expense Summary */}
      <section className="stats-grid stats-grid-4" aria-label="Total expense summary">
        <StatCard
          label="Total Expense Summary"
          value={formatCurrency(totalExpenses)}
          icon={Wallet}
          tone="purple"
          footer={<span className="stat-muted-text">{transactionCount} total transactions</span>}
        />
        <StatCard
          label="Current Month Total"
          value={formatCurrency(currentMonthExpenses)}
          icon={CalendarDays}
          tone="blue"
          footer={<span className="stat-muted-text">Month-to-date spending</span>}
        />
        <StatCard
          label={`Monthly Avg. (${range}m)`}
          value={formatCurrency(rangeAvg)}
          icon={Layers}
          tone="violet"
          footer={<span className="stat-muted-text">Average across {range} months</span>}
        />
        <StatCard
          label="Top Category"
          value={topCategory ? topCategory.category : 'None yet'}
          icon={Award}
          tone="amber"
          footer={
            <span className="stat-muted-text">
              {topCategory
                ? `${formatCurrency(topCategory.total)} (${topCategory.percentage}%)`
                : 'Add expenses to see insights'}
            </span>
          }
        />
      </section>

      {/* Category-wise chart + detailed table */}
      <section className="card chart-card" aria-label="Category-wise expense chart">
        <div className="card-header">
          <div className="card-title-group">
            <span className="card-header-icon" aria-hidden="true">
              <PieChart size={18} />
            </span>
            <div>
              <h3 className="card-title">Category-wise Expense Analysis</h3>
              <p className="card-subtitle">
                Complete spending breakdown by category with share percentages
              </p>
            </div>
          </div>
        </div>

        {categorySummary.length === 0 ? (
          <div className="analytics-empty-box">
            <CategoryDonutChart
              data={[]}
              total={0}
              showLegend={false}
              emptyMessage="Add some expenses to unlock category-wise insights."
            />
          </div>
        ) : (
          <div className="analytics-category-layout">
            <div className="analytics-donut-col">
              <CategoryDonutChart
                data={categorySummary}
                total={totalExpenses}
                showLegend={false}
              />
            </div>

            <div className="category-breakdown-table-wrap">
              <table className="breakdown-table">
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col" className="num-col">Count</th>
                    <th scope="col" className="share-col">Share</th>
                    <th scope="col" className="num-col">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {categorySummary.map((item) => {
                    const meta = getCategoryMeta(item.category);
                    // Bar width represents true share of total spend, matching the % label (BUG-11)
                    const barWidth = Math.min(100, Math.max(0, Number(item.percentage) || 0));
                    return (
                      <tr key={item.category}>
                        <td>
                          <div className="cat-cell">
                            <CategoryIcon category={item.category} size="sm" />
                            <span className="cat-name-text">{item.category}</span>
                          </div>
                        </td>
                        <td className="num-col muted-cell">{item.count}</td>
                        <td className="share-col">
                          <div className="share-bar-cell">
                            <div
                              className="progress-track"
                              role="progressbar"
                              aria-label={`${item.category} share`}
                              aria-valuenow={barWidth}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            >
                              <div
                                className="progress-fill"
                                style={{ width: `${barWidth}%`, backgroundColor: meta.color }}
                              />
                            </div>
                            <span className="share-pct-text">{item.percentage}%</span>
                          </div>
                        </td>
                        <td className="num-col strong-cell">{formatCurrency(item.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan="3" className="tfoot-label">
                      Total Expenses
                    </td>
                    <td className="num-col tfoot-amount">{formatCurrency(totalExpenses)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Monthly spending chart */}
      <section className="card chart-card" aria-label="Monthly spending chart">
        <div className="card-header chart-header-flex">
          <div className="card-title-group">
            <span className="card-header-icon blue" aria-hidden="true">
              <BarChart3 size={18} />
            </span>
            <div>
              <h3 className="card-title">Monthly Spending Chart</h3>
              <p className="card-subtitle">
                Track how your total spending changes month over month
              </p>
            </div>
          </div>
          <div className="segmented-control" role="group" aria-label="Chart time range">
            <button
              type="button"
              className={`segment-btn ${range === 6 ? 'active' : ''}`}
              onClick={() => setRange(6)}
              aria-pressed={range === 6}
            >
              6 Months
            </button>
            <button
              type="button"
              className={`segment-btn ${range === 12 ? 'active' : ''}`}
              onClick={() => setRange(12)}
              aria-pressed={range === 12}
            >
              12 Months
            </button>
          </div>
        </div>

        <MonthlyBarChart data={monthlyData} />

        {/* Monthly breakdown cards */}
        <div className="monthly-breakdown-grid">
          {monthlyData.map((m) => {
            const widthPct = Math.max((m.total / maxMonthTotal) * 100, m.total > 0 ? 6 : 0);
            return (
              <div key={m.month} className={`month-tile ${m.isCurrentMonth ? 'current' : ''}`}>
                <div className="month-tile-top">
                  <span className="month-tile-label">{m.fullLabel}</span>
                  <span className="month-tile-count">{m.count} tx</span>
                </div>
                <strong className="month-tile-value">{formatCurrency(m.total)}</strong>
                <div className="progress-track thin">
                  <div
                    className={`progress-fill ${m.isCurrentMonth ? 'purple' : 'lavender'}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="analytics-insight-strip">
          <span>
            {range}-month total: <strong>{formatCurrency(rangeTotal)}</strong>
          </span>
          <span className="divider-dot">•</span>
          <span>
            Highest: <strong>{highestMonth && highestMonth.total > 0 ? `${highestMonth.fullLabel} (${formatCurrency(highestMonth.total)})` : '—'}</strong>
          </span>
          <span className="divider-dot">•</span>
          <span>
            Monthly average: <strong>{formatCurrency(rangeAvg)}</strong>
          </span>
        </div>
      </section>
    </div>
  );
}
