const express = require('express');
const {
  listExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');

const router = express.Router();

/**
 * Expense REST routes — thin declarative mappings to controller functions.
 * GET    /api/expenses       list + optional search/category/date/sortBy/order query params
 * GET    /api/expenses/:id   fetch single expense by ID
 * POST   /api/expenses       create new expense
 * PUT    /api/expenses/:id   replace editable fields of an existing expense
 * DELETE /api/expenses/:id   delete an expense
 */
router.get('/', listExpenses);
router.get('/:id', getExpenseById);
router.post('/', createExpense);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);

module.exports = router;
