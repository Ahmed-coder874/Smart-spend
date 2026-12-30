const { createApp } = require('../backend/app');

/**
 * Vercel Serverless Function entry point.
 *
 * IMPORTANT:
 * - Do not call app.listen() here — Vercel invokes this handler per request.
 * - The Express app keeps the same /api/* routes as local development.
 * - PostgreSQL (DATABASE_URL) must be configured for persistent storage on Vercel.
 */
const app = createApp();

module.exports = app;
