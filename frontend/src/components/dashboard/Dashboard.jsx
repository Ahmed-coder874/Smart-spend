import {
  Wallet,
  ReceiptText,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  ArrowRight,
  PieChart,
  BarChart3,
} from 'lucide-react';
import StatCard from '../ui/StatCard';
import EmptyState from '../ui/EmptyState';
import CategoryDonutChart from '../charts/CategoryDonutChart';
import MonthlyBarChart from '../charts/MonthlyBarChart';
import Sparkline from '../charts/Sparkline';
import CategoryIcon from '../expenses/CategoryIcon';
import CategoryBadge from '../expenses/CategoryBadge';
import ExpenseActions from '../expenses/ExpenseActions';
import { formatCurrency, formatDate, getCurrentMonthLabel } from '../../utils/formatters';
import { computeMonthTrend, computeRangeStats } from '../../utils/analytics';

/**
 * Dashboard view — summary KPI cards, category & monthly charts and recent transactions table.
 */
export default function Dashboard({
  summary,
  onNavigate,
  onAddClick,
  onEdit,
  onDelete,
}) {
  if (!summary) return null;

  const {
    totalExpenses,
    currentMonthExpenses,
    previousMonthExpenses,
    currentMonthTransactions,
    transactionCount,
    averageExpense,
    categorySummary = [],
    monthlySummary = [],
    topCategory,
    recentTransactions = [],
  } = summary;

  // Pure business calculations live in utils/analytics.js
  const monthTrend = computeMonthTrend(currentMonthExpenses, previousMonthExpenses);
  const {
    rangeTotal: sixMonthTotal,
    rangeAvg: sixMonthAvg,
    highestMonth: peakMonth,
  } = computeRangeStats(monthlySummary);
  const sparklineValues = monthlySummary.map((m) => m.total);

  return (
    <div className="page-stack">
      {/* 3 Summary Cards: Total Expenses, Monthly Expenses, Transactions */}
      <section className="stats-grid" aria-label="Expense summary metrics">
        <StatCard
          label="Total Expenses"
          value={formatCurrency(totalExpenses)}
          icon={Wallet}
          tone="purple"
        >
          <div className="stat-footer-split">
            <span className="stat-muted-text">
              Across {categorySummary.length} active{' '}
              {categorySummary.length === 1 ? 'category' : 'categories'}
            </span>
            <Sparkline values={sparklineValues} color="#635bff" />
          </div>
        </StatCard>

        <StatCard
          label="Monthly Expenses"
          value={formatCurrency(currentMonthExpenses)}
          icon={CalendarDays}
          tone="blue"
        >
          {monthTrend ? (
            <div className="stat-footer-trend">
              <span className={`trend-badge ${monthTrend.direction === 'down' ? 'positive' : 'warning'}`}>
                {monthTrend.direction === 'down' ? (
                  <TrendingDown size={13} />
                ) : (
                  <TrendingUp size={13} />
                )}
                {monthTrend.direction === 'up' ? '+' : '-'}
                {monthTrend.pct}%
              </span>
              <span className="stat-muted-text">vs last month</span>
            </div>
          ) : (
            <span className="stat-muted-text">{getCurrentMonthLabel()}</span>
          )}
        </StatCard>

        <StatCard
          label="Transactions"
          value={transactionCount}
          icon={ReceiptText}
          tone="violet"
        >
          <div className="stat-footer-split">
            <span className="stat-muted-text">
              {currentMonthTransactions} this month
            </span>
            {transactionCount > 0 && (
              <span className="stat-pill-note">Avg {formatCurrency(averageExpense)}</span>
            )}
          </div>
        </StatCard>
      </section>

      {/* Charts Row */}
      <section className="grid-2" aria-label="Spending charts">
        <div className="card chart-card">
          <div className="card-header">
            <div className="card-title-group">
              <span className="card-header-icon blue" aria-hidden="true">
                <BarChart3 size={18} />
              </span>
              <div>
                <h3 className="card-title">Monthly Spending</h3>
                <p className="card-subtitle">Spending trend over the last 6 months</p>
              </div>
            </div>
            <button
              type="button"
              className="btn-link"
              onClick={() => onNavigate('analytics')}
            >
              Details <ArrowRight size={14} />
            </button>
          </div>

          <MonthlyBarChart data={monthlySummary} />

          <div className="chart-insights-row">
            <div className="mini-insight">
              <span className="mini-insight-label">6-Month Total</span>
              <strong className="mini-insight-value">{formatCurrency(sixMonthTotal)}</strong>
            </div>
            <div className="mini-insight">
              <span className="mini-insight-label">Monthly Avg.</span>
              <strong className="mini-insight-value">{formatCurrency(sixMonthAvg)}</strong>
            </div>
            <div className="mini-insight">
              <span className="mini-insight-label">Highest Month</span>
              <strong className="mini-insight-value">
                {peakMonth && peakMonth.total > 0 ? peakMonth.label : '—'}
              </strong>
            </div>
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <div className="card-title-group">
              <span className="card-header-icon" aria-hidden="true">
                <PieChart size={18} />
              </span>
              <div>
                <h3 className="card-title">Category-wise Spending</h3>
                <p className="card-subtitle">
                  {topCategory
                    ? `${topCategory.category} is your biggest expense category`
                    : 'Distribution of expenses by category'}
                </p>
              </div>
            </div>
          </div>

          <CategoryDonutChart
            data={categorySummary}
            total={totalExpenses}
            limit={5}
            onViewAll={() => onNavigate('analytics')}
            emptyMessage="Start adding expenses to see your category breakdown here."
          />
        </div>
      </section>

      {/* Recent Transactions Table */}
      <section className="card recent-card" aria-label="Recent transactions table">
        <div className="card-header recent-card-header">
          <div className="card-title-group">
            <span className="card-header-icon" aria-hidden="true">
              <ReceiptText size={18} />
            </span>
            <div>
              <h3 className="card-title">Recent Transactions</h3>
              <p className="card-subtitle">Your latest recorded expenses</p>
            </div>
          </div>
          {recentTransactions.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('expenses')}
            >
              View all <ArrowRight size={15} />
            </button>
          )}
        </div>

        {recentTransactions.length === 0 ? (
          <EmptyState
            variant="empty"
            actionLabel="Add Your First Expense"
            onAction={onAddClick}
          />
        ) : (
          <div className="recent-table-wrap">
            <table className="expense-table recent-table">
              <thead>
                <tr>
                  <th scope="col">Transaction</th>
                  <th scope="col" className="col-cat">Category</th>
                  <th scope="col" className="col-date">Date</th>
                  <th scope="col" className="th-amount">Amount</th>
                  <th scope="col" className="th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((expense) => (
                  <tr key={expense.id}>
                    <td className="td-title">
                      <div className="td-title-cell">
                        <CategoryIcon category={expense.category} size="sm" />
                        <div className="td-title-text">
                          <span className="expense-name" title={expense.title}>
                            {expense.title}
                          </span>
                          <span className="recent-mobile-date">{formatDate(expense.date)}</span>
                          {expense.description && (
                            <span className="expense-desc recent-desc-col" title={expense.description}>
                              {expense.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="col-cat">
                      <CategoryBadge category={expense.category} />
                    </td>
                    <td className="td-date col-date">{formatDate(expense.date)}</td>
                    <td className="td-amount">{formatCurrency(expense.amount)}</td>
                    <td className="td-actions">
                      <ExpenseActions
                        expense={expense}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        variant="icon"
                        iconSize={15}
                        editTitle="Edit expense"
                        deleteTitle="Delete expense"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
