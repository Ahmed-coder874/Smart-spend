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
 * Returns allowed CORS origins.
 * - Local dev/preview defaults are always included.
 * - CORS_ORIGIN can add comma-separated origins (e.g. custom domain).
 * - Vercel deployment URLs are included automatically when present.
 */
function getAllowedOrigins() {
  const origins = new Set(DEFAULT_ALLOWED_ORIGINS);

  if (process.env.CORS_ORIGIN && process.env.CORS_ORIGIN.trim()) {
    for (const origin of process.env.CORS_ORIGIN.split(',')) {
      const trimmed = origin.trim();
      if (trimmed) origins.add(trimmed);
    }
  }

  // Vercel exposes deployment URLs without protocol.
  for (const value of [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (value && String(value).trim()) {
      origins.add(`https://${String(value).trim()}`);
    }
  }

  return [...origins];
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

  // Restrict cross-origin browser access to trusted frontend origins.
  // - Requests without an Origin header (Postman, curl, server-to-server) are allowed.
  // - Same-origin requests are allowed (important for single-domain Vercel deployment).
  // - Disallowed origins receive no Access-Control-Allow-Origin header so browsers block them.
  app.use((req, res, next) => {
    const allowedOrigins = getAllowedOrigins();
    const requestHost = req.headers['x-forwarded-host'] || req.headers.host;
    const requestProtocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';

    return cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);

        // Allow same-origin browser requests (single Vercel project / reverse proxy).
        if (requestHost) {
          const sameOrigin = `${requestProtocol}://${requestHost}`;
          if (origin === sameOrigin) return callback(null, true);
        }

        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    })(req, res, next);
  });

  app.use(express.json({ limit: '100kb' }));

  // Note: persistence file initialization happens lazily & race-safely inside db.readAll()
  // and awaited upfront in server.js — no unawaited background writes here.

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    const db = require('./src/db');
    res.status(200).json({
      status: 'ok',
      service: 'SmartSpend API',
      storage: db.getStorageMode(),
    });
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
