const { randomUUID } = require('crypto');
const db = require('../db');
const { validateExpensePayload } = require('../validation');
const { queryExpenses } = require('../services/expenseQueryService');
const { sendValidationError, sendNotFound } = require('../utils/httpResponses');

/**
 * Controllers for /api/expenses.
 * Controllers orchestrate validation, persistence and HTTP status codes;
 * routes stay thin declarative mappings and business rules live in modules.
 */

/**
 * GET /api/expenses
 * Returns matching expenses (default: newest first). See expenseQueryService for query params.
 */
async function listExpenses(req, res, next) {
  try {
    const expenses = await db.readAll();
    const result = queryExpenses(expenses, req.query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/expenses/:id
 * Returns a single expense or 404 { message } when the ID does not exist.
 */
async function getExpenseById(req, res, next) {
  try {
    const expense = await db.getExpenseById(req.params.id);
    if (!expense) {
      return sendNotFound(res);
    }
    res.status(200).json(expense);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/expenses
 * Validates and creates an expense with a server-generated UUID and timestamps.
 * Client-supplied id/createdAt/unknown properties are never trusted.
 */
async function createExpense(req, res, next) {
  try {
    const { valid, errors, value } = validateExpensePayload(req.body);
    if (!valid) {
      return sendValidationError(res, errors);
    }

    const now = new Date().toISOString();
    const expense = {
      id: randomUUID(),
      ...value,
      createdAt: now,
      updatedAt: now,
    };

    const created = await db.createExpense(expense);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/expenses/:id
 * Updates all editable fields while preserving id and createdAt.
 * Missing IDs return 404 (checked before body validation).
 */
async function updateExpense(req, res, next) {
  try {
    const existing = await db.getExpenseById(req.params.id);
    if (!existing) {
      return sendNotFound(res);
    }

    const { valid, errors, value } = validateExpensePayload(req.body);
    if (!valid) {
      return sendValidationError(res, errors);
    }

    const updated = await db.updateExpense(req.params.id, {
      ...value,
      updatedAt: new Date().toISOString(),
    });

    if (!updated) {
      return sendNotFound(res);
    }

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/expenses/:id
 * Deletes and returns the removed expense, or 404 without touching disk.
 */
async function deleteExpense(req, res, next) {
  try {
    const deleted = await db.deleteExpense(req.params.id);
    if (!deleted) {
      return sendNotFound(res);
    }
    res.status(200).json({ message: 'Expense deleted successfully.', expense: deleted });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
};
