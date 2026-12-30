import { useState } from 'react';
import { AlertCircle, RotateCw, ServerCrash, PlusCircle, Pencil } from 'lucide-react';
import Sidebar from './components/layout/Sidebar';
import MobileNav from './components/layout/MobileNav';
import Topbar from './components/layout/Topbar';
import Dashboard from './components/dashboard/Dashboard';
import ExpensesView from './components/expenses/ExpensesView';
import Analytics from './components/analytics/Analytics';
import ExpenseForm from './components/expenses/ExpenseForm';
import Modal from './components/ui/Modal';
import ConfirmDialog from './components/ui/ConfirmDialog';
import { DashboardSkeleton } from './components/ui/Skeletons';
import { useExpenses } from './hooks/useExpenses';
import { useToast } from './hooks/useToast';

export default function App() {
  const {
    expenses,
    summary,
    loading,
    refreshing,
    error,
    refresh,
    addExpense,
    editExpense,
    removeExpense,
  } = useExpenses();
  const { showToast } = useToast();

  const [activeView, setActiveView] = useState('dashboard');

  // Form modal state: null when closed, { expense } when open (expense null => Add mode)
  const [formModal, setFormModal] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleNavigate = (view) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAddModal = () => {
    if (!isSaving) setFormModal({ expense: null });
  };
  const openEditModal = (expense) => {
    if (!isSaving) setFormModal({ expense });
  };
  const closeFormModal = () => {
    // Never dismiss the form modal mid-save so errors always stay visible (BUG-07)
    if (!isSaving) setFormModal(null);
  };

  /**
   * Persists a new or updated expense via the real backend API.
   * - On full success: closes modal + success toast.
   * - On post-save refresh failure: still closes modal (the save DID succeed on server!)
   *   and shows an 'info' toast plus the inline retry banner (never a false "save failed").
   * - On mutation failure: shows an error toast and rethrows so ExpenseForm renders
   *   inline field errors + .form-alert-error inside the still-open modal.
   */
  const handleSaveExpense = async (values) => {
    if (isSaving) return;
    const editingExpense = formModal?.expense || null;
    setIsSaving(true);
    try {
      const { refreshed } = editingExpense
        ? await editExpense(editingExpense.id, values)
        : await addExpense(values);

      setFormModal(null);
      if (refreshed) {
        showToast(
          editingExpense ? 'Expense updated successfully!' : 'New expense added successfully!',
          'success'
        );
      } else {
        showToast(
          editingExpense
            ? 'Changes saved on server, but list refresh failed — use Retry to sync.'
            : 'Expense saved on server, but list refresh failed — use Retry to sync.',
          'info'
        );
      }
    } catch (err) {
      showToast(err?.message || 'Failed to save expense.', 'error');
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async (expense) => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      const { refreshed } = await removeExpense(expense.id);
      setDeleteTarget(null);
      showToast(
        refreshed
          ? `Deleted "${expense.title}"`
          : `"${expense.title}" was deleted on server, but list refresh failed — use Retry to sync.`,
        refreshed ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err?.message || 'Failed to delete expense.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleManualRefresh = async () => {
    const ok = await refresh({ silent: true });
    if (ok) {
      showToast('Data refreshed from server', 'info');
    } else {
      showToast('Refresh failed. Please check if the backend server is running.', 'error');
    }
  };

  const totalExpenses = summary?.totalExpenses || 0;

  const renderMainContent = () => {
    if (loading) {
      return <DashboardSkeleton />;
    }

    // Initial load failure (nothing loaded yet) — show clear offline/server guidance
    if (error && expenses.length === 0 && !summary) {
      return (
        <div className="card server-error-card">
          <div className="server-error-icon">
            <ServerCrash size={36} />
          </div>
          <h2>Cannot connect to the SmartSpend server</h2>
          <p className="server-error-detail">{error}</p>
          <div className="server-error-hint">
            <strong>Quick fix:</strong> If running locally, open a terminal in the <code>backend</code> folder
            and run <code>npm run dev</code> (or <code>npm start</code>), then click Retry. If deployed,
            confirm the <code>/api/health</code> endpoint and database environment variables are configured.
          </div>
          <button type="button" className="btn btn-primary" onClick={() => refresh()}>
            <RotateCw size={17} /> Retry Connection
          </button>
        </div>
      );
    }

    return (
      <>
        {error && (
          <div className="inline-error-banner" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => refresh({ silent: true })}>
              Retry
            </button>
          </div>
        )}

        {activeView === 'dashboard' && summary && (
          <Dashboard
            summary={summary}
            onNavigate={handleNavigate}
            onAddClick={openAddModal}
            onEdit={openEditModal}
            onDelete={setDeleteTarget}
          />
        )}

        {activeView === 'expenses' && (
          <ExpensesView
            expenses={expenses}
            onAddClick={openAddModal}
            onEdit={openEditModal}
            onDelete={setDeleteTarget}
          />
        )}

        {activeView === 'analytics' && summary && (
          <Analytics summary={summary} expenses={expenses} />
        )}
      </>
    );
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onNavigate={handleNavigate}
        totalExpenses={totalExpenses}
        transactionCount={expenses.length}
        topCategory={summary?.topCategory || null}
        onAddClick={openAddModal}
      />

      <div className="main-wrapper">
        <Topbar
          activeView={activeView}
          onAddClick={openAddModal}
          onRefresh={handleManualRefresh}
          refreshing={refreshing}
        />

        <main className="main-content">{renderMainContent()}</main>

        <footer className="app-footer">
          <span>SmartSpend – Personal Expense Tracker</span>
          <span>Built with React, Node.js &amp; Express</span>
        </footer>
      </div>

      <MobileNav activeView={activeView} onNavigate={handleNavigate} />

      {/* Add / Edit Expense Modal */}
      <Modal
        isOpen={Boolean(formModal)}
        onClose={closeFormModal}
        dismissible={!isSaving}
        icon={formModal?.expense ? Pencil : PlusCircle}
        maxWidth="580px"
        title={formModal?.expense ? 'Edit Expense' : 'Add Expense'}
        subtitle={
          formModal?.expense
            ? 'Update the details below and save your changes.'
            : 'Record a new expense to keep your budget on track.'
        }
      >
        {formModal && (
          <ExpenseForm
            key={formModal.expense?.id || 'new'}
            initialExpense={formModal.expense}
            onSubmit={handleSaveExpense}
            onCancel={closeFormModal}
            submitting={isSaving}
          />
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        expense={deleteTarget}
        onCancel={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}
