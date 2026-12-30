import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, expenseApi } from '../api/expenseApi';

/**
 * Guard against malformed payloads that would otherwise crash React render (BUG-13).
 */
function isValidSummaryPayload(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    typeof value.totalExpenses === 'number'
  );
}

/**
 * Custom hook that coordinates expense data and analytics from the real backend API.
 * - Ignores stale overlapping responses via a monotonic request ID (BUG-08 race fix).
 * - Validates response shapes before committing state (BUG-13 crash fix).
 * - Mutations only throw when the write itself fails; post-mutation refresh failures
 *   are reported via `refreshed: false` + `error` state so UI never lies about saves (BUG-09).
 */
export function useExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const latestRequestIdRef = useRef(0);

  const fetchAll = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++latestRequestIdRef.current;

    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const [expenseList, analyticsSummary] = await Promise.all([
        expenseApi.getExpenses(),
        expenseApi.getAnalyticsSummary(),
      ]);

      // A newer request has started (or the component unmounted) — ignore stale result
      if (requestId !== latestRequestIdRef.current) return false;

      if (!Array.isArray(expenseList) || !isValidSummaryPayload(analyticsSummary)) {
        throw new ApiError(
          'Unexpected response from the server. Expected a list of expenses and an analytics summary.',
          200
        );
      }

      setExpenses(expenseList);
      setSummary(analyticsSummary);
      setError(null);
      return true;
    } catch (err) {
      if (requestId !== latestRequestIdRef.current) return false;
      setError(err.message || 'Failed to load expenses from the server.');
      return false;
    } finally {
      if (requestId === latestRequestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchAll();
    return () => {
      // Invalidate in-flight requests on unmount (also guards StrictMode remount races)
      latestRequestIdRef.current += 1;
    };
  }, [fetchAll]);

  const runMutationWithRefresh = useCallback(
    async (mutationFn) => {
      const record = await mutationFn();
      const refreshed = await fetchAll({ silent: true });
      return { record, refreshed };
    },
    [fetchAll]
  );

  const addExpense = useCallback(
    (values) => runMutationWithRefresh(() => expenseApi.createExpense(values)),
    [runMutationWithRefresh]
  );

  const editExpense = useCallback(
    (id, values) => runMutationWithRefresh(() => expenseApi.updateExpense(id, values)),
    [runMutationWithRefresh]
  );

  const removeExpense = useCallback(
    (id) => runMutationWithRefresh(() => expenseApi.deleteExpense(id)),
    [runMutationWithRefresh]
  );

  return {
    expenses,
    summary,
    loading,
    refreshing,
    error,
    refresh: fetchAll,
    addExpense,
    editExpense,
    removeExpense,
  };
}
