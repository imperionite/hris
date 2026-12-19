import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { pinoHttp } from 'pino-http';

import { env } from './config/env.js';
import { logger } from './utils/logger.js';

import { generalLimiter } from './middleware/rate-limit.middleware.js';
import { notFoundMiddleware } from './middleware/not-found.middleware.js';
import { errorMiddleware } from './middleware/error.middleware.js';

import pool from './config/database.js';

import routes from './routes/index.js';

const app = express();

const allowedOrigins = env.FRONTEND_URL;

// Basic security
app.disable('x-powered-by');

app.use(helmet());

// CORS
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },

    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    allowedHeaders: ['Content-Type', 'Authorization'],

    credentials: false,
    maxAge: 600,
  }),
);

// Request logging
app.use(
  pinoHttp({
    logger,
    autoLogging: true,
  }),
);

// Request body parsing
app.use(
  express.json({
    limit: '1mb',
  }),
);

app.use(
  express.urlencoded({
    extended: false,
    limit: '1mb',
  }),
);

// General rate limiting
app.use('/api', generalLimiter);

// Root endpoint
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'HRIS API',
    version: '1.0.0',
  });
});

// Liveness check: confirms the application is running.
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
  });
});

// Readiness check: confirms the database is reachable.
app.get('/api/v1/ready', async (_req, res) => {
  try {
    await pool.query('SELECT 1');

    res.status(200).json({
      success: true,
      status: 'ready',
      database: 'connected',
    });
  } catch (error) {
    logger.error({ err: error }, 'Database readiness check failed');

    res.status(503).json({
      success: false,
      status: 'not_ready',
      message: 'Database unavailable',
    });
  }
});

// API routes
app.use('/api/v1', routes);

// Authentication routes will be registered here.
// Employee routes will be registered here.

// 404 handling
app.use(notFoundMiddleware);

// Centralized error handling
app.use(errorMiddleware);

export default app;
