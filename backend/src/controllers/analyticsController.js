const db = require('../db');
const { computeAnalyticsSummary } = require('../analytics');

/**
 * GET /api/analytics/summary
 * Returns aggregated totals, category breakdown, 6-month trend and recent transactions.
 */
async function getAnalyticsSummary(req, res, next) {
  try {
    const expenses = await db.readAll();
    const summary = computeAnalyticsSummary(expenses);
    res.status(200).json(summary);
  } catch (err) {
    next(err);
  }
}

module.exports = { getAnalyticsSummary };
