import { createServer } from 'node:http';

import { env } from './config/env.js';
import pool from './config/database.js';
import { logger } from './utils/logger.js';
import app from './app.js';

const server = createServer(app);

server.listen(env.PORT, '0.0.0.0', () => {
  logger.info({ port: env.PORT }, 'HRIS API server started');
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down HRIS API');

  server.close(async (error) => {
    if (error) {
      logger.error({ err: error }, 'HTTP server shutdown failed');
      process.exitCode = 1;
    }

    try {
      await pool.end();
      logger.info('Database connections closed');
    } catch (dbError) {
      logger.error({ err: dbError }, 'Database shutdown failed');
      process.exitCode = 1;
    }
  });
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
