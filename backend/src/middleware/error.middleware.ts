import type { Request, Response, NextFunction } from 'express';

import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';

export function errorMiddleware(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      statusCode: 422,
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  logger.error({ err: error }, 'Unhandled application error');

  return res.status(500).json({
    success: false,
    message: 'An unexpected error occurred',
    statusCode: 500,
  });
}
