/**
 * Shared HTTP JSON response helpers so success and error envelopes stay consistent
 * across every controller and middleware.
 */
const VALIDATION_ERROR_MESSAGE = 'Validation failed. Please fix the highlighted fields.';
const NOT_FOUND_MESSAGE = 'Expense not found with the given ID.';

/**
 * Sends an error response in the shape { message, errors? }.
 */
function sendError(res, status, message, errors) {
  const payload = errors ? { message, errors } : { message };
  return res.status(status).json(payload);
}

/**
 * Sends the standard 400 validation error envelope.
 */
function sendValidationError(res, errors) {
  return sendError(res, 400, VALIDATION_ERROR_MESSAGE, errors);
}

/**
 * Sends a 404 not-found error envelope.
 */
function sendNotFound(res, message = NOT_FOUND_MESSAGE) {
  return sendError(res, 404, message);
}

module.exports = {
  VALIDATION_ERROR_MESSAGE,
  NOT_FOUND_MESSAGE,
  sendError,
  sendValidationError,
  sendNotFound,
};
