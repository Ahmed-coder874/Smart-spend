const { createApp } = require('./app');
const db = require('./src/db');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    // Initialize persistence (JSON file locally, PostgreSQL when DATABASE_URL is set)
    // before accepting traffic.
    await db.ensureStorage();

    const app = createApp();
    const server = app.listen(PORT);

    server.on('listening', () => {
      console.log(`SmartSpend API server running at http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
      console.log(`Storage mode: ${db.getStorageMode()}`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `Port ${PORT} is already in use. Stop the other process or set PORT to a free port.`
        );
      } else {
        console.error('Server error:', err);
      }
      process.exit(1);
    });

    // Graceful shutdown so in-flight work can complete before exit.
    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Shutting down SmartSpend API gracefully...`);
      const forceTimer = setTimeout(() => process.exit(1), 5000);
      forceTimer.unref();
      server.close(async () => {
        try {
          await db.close();
        } finally {
          process.exit(0);
        }
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start SmartSpend server:', err);
    process.exit(1);
  }
}

startServer();
