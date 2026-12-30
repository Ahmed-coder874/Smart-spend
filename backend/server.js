const { createApp } = require('./app');
const { ensureDataFile } = require('./src/db');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    // Initialize data file (and seed on first run) before accepting traffic
    await ensureDataFile();

    const app = createApp();
    const server = app.listen(PORT);

    server.on('listening', () => {
      console.log(`SmartSpend API server running at http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Stop the other process or set PORT to a free port.`);
      } else {
        console.error('Server error:', err);
      }
      process.exit(1);
    });

    // Graceful shutdown so in-flight writes can complete before exit
    const shutdown = (signal) => {
      console.log(`Received ${signal}. Shutting down SmartSpend API gracefully...`);
      const forceTimer = setTimeout(() => process.exit(1), 5000);
      forceTimer.unref();
      server.close(() => {
        process.exit(0);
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
