import { Plus, WalletCards, Sparkles } from 'lucide-react';
import CategoryIcon from '../expenses/CategoryIcon';
import { NAV_ITEMS } from '../../constants';
import { formatCurrency } from '../../utils/formatters';

/**
 * Desktop sidebar (full width on large screens, compact icon rail on tablets).
 * Navigation: Dashboard, Transactions, Analytics.
 */
export default function Sidebar({
  activeView,
  onNavigate,
  totalExpenses,
  transactionCount,
  topCategory,
  onAddClick,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logo" aria-hidden="true">
          <WalletCards size={24} strokeWidth={2.2} />
        </div>
        <div className="brand-text">
          <span className="brand-name">SmartSpend</span>
          <span className="brand-tagline">Personal Finance</span>
        </div>
      </div>

      <button
        type="button"
        className="btn btn-primary sidebar-add-btn"
        onClick={onAddClick}
        title="Add new expense"
      >
        <Plus size={19} strokeWidth={2.5} />
        <span>Add Expense</span>
      </button>

      <nav className="sidebar-nav" aria-label="Main navigation">
        <span className="nav-section-label">MENU</span>
        <ul className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={item.label}
                >
                  <Icon size={20} strokeWidth={isActive ? 2.3 : 2} />
                  <span className="nav-label">{item.label}</span>
                  {item.id === 'expenses' && transactionCount > 0 && (
                    <span className="nav-count-badge">{transactionCount}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        {topCategory ? (
          <div className="sidebar-insight-card">
            <div className="sidebar-insight-head">
              <Sparkles size={14} />
              <span>Top Category</span>
            </div>
            <div className="sidebar-insight-body">
              <CategoryIcon category={topCategory.category} size="sm" />
              <div className="sidebar-insight-text">
                <strong>{topCategory.category}</strong>
                <span>{formatCurrency(topCategory.total)}</span>
              </div>
            </div>
            <p className="sidebar-insight-sub">
              {topCategory.percentage}% of {formatCurrency(totalExpenses)}
            </p>
          </div>
        ) : (
          <div className="sidebar-insight-card">
            <div className="sidebar-insight-head">
              <Sparkles size={14} />
              <span>Total Tracked</span>
            </div>
            <p className="sidebar-insight-sub" style={{ marginTop: 8 }}>
              {formatCurrency(totalExpenses)} across 0 categories
            </p>
          </div>
        )}
        <p className="sidebar-course-note">AI Assisted Software Development Lab</p>
      </div>
    </aside>
  );
}
