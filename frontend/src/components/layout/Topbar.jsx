import { Plus, RotateCw } from 'lucide-react';
import { NAV_ITEMS } from '../../constants';
import { getCurrentMonthLabel } from '../../utils/formatters';

/**
 * Top header bar with view icon badge, page heading, sync button and primary Add Expense action.
 */
export default function Topbar({ activeView, onAddClick, onRefresh, refreshing }) {
  const meta = NAV_ITEMS.find((item) => item.id === activeView) || NAV_ITEMS[0];
  const ViewIcon = meta.icon;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className={`topbar-icon-badge topbar-icon-${meta.tone}`} aria-hidden="true">
          <ViewIcon size={21} strokeWidth={2.2} />
        </div>
        <div className="topbar-heading-text">
          <h1 className="page-title">{meta.label}</h1>
          <p className="page-subtitle">
            {activeView === 'dashboard'
              ? `${getCurrentMonthLabel()} • ${meta.subtitle}`
              : meta.subtitle}
          </p>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="icon-btn refresh-btn"
          onClick={onRefresh}
          disabled={refreshing}
          title="Refresh data from server"
          aria-label="Refresh data from server"
        >
          <RotateCw size={18} className={refreshing ? 'spin' : ''} />
        </button>
        <button type="button" className="btn btn-primary topbar-add-btn" onClick={onAddClick}>
          <Plus size={18} strokeWidth={2.5} />
          <span>Add Expense</span>
        </button>
      </div>
    </header>
  );
}
