const express = require('express');
const { getAnalyticsSummary } = require('../controllers/analyticsController');

const router = express.Router();

/**
 * GET /api/analytics/summary — aggregated totals, category breakdown, 6-month trend & recent items
 */
router.get('/summary', getAnalyticsSummary);

module.exports = router;
