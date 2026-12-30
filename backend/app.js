const express = require('express');
const cors = require('cors');
const expenseRoutes = require('./src/routes/expenseRoutes');
const analyticsRoutes = require('./src/routes/analyticsRoutes');
const { sendError } = require('./src/utils/httpResponses');

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

/**
 * Returns allowed CORS origins (override via CORS_ORIGIN comma-separated env variable).
 */
function getAllowedOrigins() {
  if (process.env.CORS_ORIGIN && process.env.CORS_ORIGIN.trim()) {
    return process.env.CORS_ORIGIN
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }
  return DEFAULT_ALLOWED_ORIGINS;
}

/**
 * Builds and configures the Express application.
 * Exported separately from server.js so tests can spin it up on an ephemeral port.
 */
function createApp() {
  const app = express();

  // Basic security headers on every response (API JSON only — no framing or MIME sniffing)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Restrict cross-origin browser access to the frontend dev/preview origins.
  // Requests without an Origin header (Postman, curl, server-to-server) are allowed.
  // Disallowed origins receive no Access-Control-Allow-Origin header so browsers block them.
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || getAllowedOrigins().includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // Note: persistence file initialization happens lazily & race-safely inside db.readAll()
  // and awaited upfront in server.js — no unawaited background writes here.

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'SmartSpend API' });
  });

  // Domain routes
  app.use('/api/expenses', expenseRoutes);
  app.use('/api/analytics', analyticsRoutes);

  // 404 handler for unknown /api routes (consistent JSON envelope)
  app.use('/api', (req, res) => {
    sendError(res, 404, `API endpoint not found: ${req.method} ${req.originalUrl}`);
  });

  // Global error handling middleware (must have 4 args to be recognized by Express)
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    // Malformed JSON body thrown by express.json()
    if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
      return sendError(res, 400, 'Invalid JSON payload in request body.');
    }
    if (err.type === 'entity.too.large') {
      return sendError(res, 413, 'Request payload is too large.');
    }

    // Log full details on the server only; never leak stack traces or file paths to clients
    console.error('[Server Error]', err);
    return sendError(res, 500, 'Internal server error while processing your request.');
  });

  return app;
}

module.exports = { createApp };
